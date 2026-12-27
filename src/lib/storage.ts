import "server-only";
import { randomUUID } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { get as getBlob, put as putBlob } from "@vercel/blob";
import { neon } from "@neondatabase/serverless";
import { Redis } from "@upstash/redis";
import { createInitialBuiras, createInitialState } from "./seed";
import type {
  BuiraEntry,
  LeaderboardSnapshot,
  PersistedState,
  PointLog,
  Ranger,
} from "./types";

const REDIS_STATE_KEY = "pixels:rotm:state:v1";
const BLOB_STATE_PATH = "rotm/state.json";
const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_DATA_FILE = path.join(LOCAL_DATA_DIR, "leaderboard.json");
const MAX_LOGS = 60;

type StorageKind = LeaderboardSnapshot["storageBackend"];

function detectBackend(): StorageKind {
  if (process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0) {
    return "neon";
  }
  const redisUrl =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const redisToken =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (redisUrl && redisToken) {
    return "upstash";
  }
  if (
    (process.env.BLOB_READ_WRITE_TOKEN &&
      process.env.BLOB_READ_WRITE_TOKEN.trim().length > 0) ||
    (process.env.BLOB_STORE_ID && process.env.BLOB_STORE_ID.trim().length > 0)
  ) {
    return "vercel-blob";
  }
  if (!process.env.VERCEL) {
    return "local-file";
  }
  return "memory-readonly";
}

function sortByScore<
  T extends { points: number; updatedAt: string; name: string },
>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.updatedAt !== a.updatedAt) {
      return b.updatedAt.localeCompare(a.updatedAt);
    }
    return a.name.localeCompare(b.name);
  });
}

function normalizeLoadedState(raw: PersistedState): PersistedState {
  return {
    ...raw,
    config: {
      ...raw.config,
      buiraSubtitle:
        raw.config.buiraSubtitle ??
        "Celebrating the legendary seniors, tireless veterans, and iconic Pixels moments of the month.",
    },
    rangers: Array.isArray(raw.rangers) ? raw.rangers : [],
    buiras: Array.isArray(raw.buiras) ? raw.buiras : createInitialBuiras(),
    logs: Array.isArray(raw.logs) ? raw.logs : [],
    cheers:
      raw.cheers && typeof raw.cheers === "object"
        ? raw.cheers
        : {},
    predictions:
      raw.predictions && typeof raw.predictions === "object"
        ? raw.predictions
        : {},
  };
}

function buildSnapshot(
  state: PersistedState,
  backend: StorageKind
): LeaderboardSnapshot {
  return {
    config: state.config,
    rangers: sortByScore(state.rangers),
    buiras: sortByScore(state.buiras ?? []),
    logs: state.logs.slice(0, MAX_LOGS),
    cheers: state.cheers ?? {},
    predictions: state.predictions ?? {},
    storageBackend: backend,
    persistenceConfigured: backend !== "memory-readonly",
  };
}

function getUpstashClient(): Redis {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    "";
  return new Redis({ url, token });
}

let neonSchemaReady = false;

function getNeonSql() {
  return neon(process.env.DATABASE_URL!);
}

async function ensureNeonSchema(): Promise<void> {
  if (neonSchemaReady) return;
  const sql = getNeonSql();
  await sql`
    CREATE TABLE IF NOT EXISTS rotm_state (
      id TEXT PRIMARY KEY,
      payload JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  neonSchemaReady = true;
}

async function readPersistedState(): Promise<{
  state: PersistedState;
  backend: StorageKind;
}> {
  const backend = detectBackend();

  if (backend === "neon") {
    await ensureNeonSchema();
    const sql = getNeonSql();
    const rows = await sql`
      SELECT payload FROM rotm_state WHERE id = 'primary' LIMIT 1
    `;
    if (rows.length > 0 && rows[0]?.payload) {
      return {
        state: normalizeLoadedState(rows[0].payload as PersistedState),
        backend,
      };
    }
    const seed = createInitialState();
    await sql`
      INSERT INTO rotm_state (id, payload, updated_at)
      VALUES ('primary', ${JSON.stringify(seed)}::jsonb, NOW())
      ON CONFLICT (id) DO NOTHING
    `;
    return { state: seed, backend };
  }

  if (backend === "upstash") {
    const redis = getUpstashClient();
    const existing = await redis.get<PersistedState>(REDIS_STATE_KEY);
    if (existing && typeof existing === "object" && "rangers" in existing) {
      return { state: normalizeLoadedState(existing), backend };
    }
    const seed = createInitialState();
    await redis.set(REDIS_STATE_KEY, seed);
    return { state: seed, backend };
  }

  if (backend === "vercel-blob") {
    try {
      const result = await getBlob(BLOB_STATE_PATH, {
        access: "private",
        useCache: false,
      });
      if (result && result.statusCode === 200 && result.stream) {
        const text = await new Response(result.stream).text();
        const parsed = JSON.parse(text) as PersistedState;
        if (parsed && Array.isArray(parsed.rangers)) {
          return { state: normalizeLoadedState(parsed), backend };
        }
      }
    } catch {
      // Seed blob on first read
    }
    const seed = createInitialState();
    await putBlob(BLOB_STATE_PATH, JSON.stringify(seed, null, 2), {
      access: "private",
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: "application/json",
    });
    return { state: seed, backend };
  }

  if (backend === "local-file") {
    try {
      const raw = await readFile(LOCAL_DATA_FILE, "utf8");
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && Array.isArray(parsed.rangers)) {
        return { state: normalizeLoadedState(parsed), backend };
      }
    } catch {
      // Seed local file on first read
    }
    const seed = createInitialState();
    await mkdir(LOCAL_DATA_DIR, { recursive: true });
    await writeFile(LOCAL_DATA_FILE, JSON.stringify(seed, null, 2), "utf8");
    return { state: seed, backend };
  }

  return { state: createInitialState(), backend: "memory-readonly" };
}

async function writePersistedState(state: PersistedState): Promise<StorageKind> {
  const backend = detectBackend();
  const normalized: PersistedState = {
    ...state,
    rangers: sortByScore(state.rangers),
    buiras: sortByScore(state.buiras ?? []),
    logs: state.logs.slice(0, MAX_LOGS),
  };

  if (backend === "neon") {
    await ensureNeonSchema();
    const sql = getNeonSql();
    await sql`
      INSERT INTO rotm_state (id, payload, updated_at)
      VALUES ('primary', ${JSON.stringify(normalized)}::jsonb, NOW())
      ON CONFLICT (id) DO UPDATE
      SET payload = EXCLUDED.payload, updated_at = NOW()
    `;
    return backend;
  }

  if (backend === "upstash") {
    const redis = getUpstashClient();
    await redis.set(REDIS_STATE_KEY, normalized);
    return backend;
  }

  if (backend === "vercel-blob") {
    await putBlob(BLOB_STATE_PATH, JSON.stringify(normalized, null, 2), {
      access: "private",
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: "application/json",
    });
    return backend;
  }

  if (backend === "local-file") {
    await mkdir(LOCAL_DATA_DIR, { recursive: true });
    await writeFile(
      LOCAL_DATA_FILE,
      JSON.stringify(normalized, null, 2),
      "utf8"
    );
    return backend;
  }

  throw new PersistenceNotConfiguredError();
}

export class PersistenceNotConfiguredError extends Error {
  constructor() {
    super(
      "No cloud database is configured on this Vercel deployment. Connect Neon Postgres (DATABASE_URL) or Upstash Redis in Vercel Marketplace -> Storage to save changes."
    );
    this.name = "PersistenceNotConfiguredError";
  }
}

export async function getLeaderboardSnapshot(): Promise<LeaderboardSnapshot> {
  const { state, backend } = await readPersistedState();
  return buildSnapshot(state, backend);
}

export async function addRanger(input: {
  name: string;
  wing: string;
  batch?: string;
  points?: number;
  avatarUrl?: string;
  reason?: string;
}): Promise<{ ranger: Ranger; snapshot: LeaderboardSnapshot }> {
  const { state } = await readPersistedState();
  const now = new Date().toISOString();
  const cleanName = input.name.trim();
  const cleanWing = input.wing.trim() || "Photography";
  const cleanBatch = (input.batch ?? "").trim();
  const initialPoints = Number.isFinite(input.points)
    ? Math.max(0, Math.round(Number(input.points)))
    : 0;

  const newRanger: Ranger = {
    id: `rng-${randomUUID().slice(0, 8)}`,
    name: cleanName,
    wing: cleanWing,
    batch: cleanBatch,
    points: initialPoints,
    avatarUrl: input.avatarUrl?.trim() || undefined,
    createdAt: now,
    updatedAt: now,
  };

  const nextLogs: PointLog[] = [...state.logs];
  if (initialPoints > 0) {
    nextLogs.unshift({
      id: `log-${randomUUID().slice(0, 8)}`,
      rangerId: newRanger.id,
      rangerName: newRanger.name,
      delta: initialPoints,
      reason: input.reason?.trim() || "Added to Ranger roster",
      createdAt: now,
    });
  }

  const nextState: PersistedState = {
    ...state,
    rangers: [...state.rangers, newRanger],
    logs: nextLogs,
  };

  const backend = await writePersistedState(nextState);
  return {
    ranger: newRanger,
    snapshot: buildSnapshot(nextState, backend),
  };
}

export async function adjustRangerPoints(input: {
  id: string;
  delta: number;
  reason?: string;
}): Promise<{ ranger: Ranger; snapshot: LeaderboardSnapshot } | null> {
  const { state } = await readPersistedState();
  const index = state.rangers.findIndex((r) => r.id === input.id);
  if (index === -1) return null;

  const target = state.rangers[index];
  const now = new Date().toISOString();
  const cleanDelta = Math.round(input.delta);
  const nextPoints = Math.max(0, target.points + cleanDelta);
  const actualDelta = nextPoints - target.points;

  const updatedRanger: Ranger = {
    ...target,
    points: nextPoints,
    updatedAt: now,
  };

  const nextRangers = [...state.rangers];
  nextRangers[index] = updatedRanger;

  const nextLogs: PointLog[] = [
    {
      id: `log-${randomUUID().slice(0, 8)}`,
      category: "ranger",
      rangerId: updatedRanger.id,
      rangerName: updatedRanger.name,
      delta: actualDelta,
      reason:
        input.reason?.trim() ||
        (actualDelta >= 0 ? "Points awarded by Admin" : "Points adjusted by Admin"),
      createdAt: now,
    },
    ...state.logs,
  ];

  const nextState: PersistedState = {
    ...state,
    rangers: nextRangers,
    logs: nextLogs,
  };

  const backend = await writePersistedState(nextState);
  return {
    ranger: updatedRanger,
    snapshot: buildSnapshot(nextState, backend),
  };
}

export async function updateRangerDetails(input: {
  id: string;
  name?: string;
  wing?: string;
  batch?: string;
  points?: number;
  avatarUrl?: string;
  reason?: string;
}): Promise<{ ranger: Ranger; snapshot: LeaderboardSnapshot } | null> {
  const { state } = await readPersistedState();
  const index = state.rangers.findIndex((r) => r.id === input.id);
  if (index === -1) return null;

  const target = state.rangers[index];
  const now = new Date().toISOString();
  const nextName = input.name?.trim() ? input.name.trim() : target.name;
  const nextWing = input.wing?.trim() ? input.wing.trim() : target.wing;
  const nextBatch =
    input.batch !== undefined ? input.batch.trim() : target.batch;
  const nextAvatar =
    input.avatarUrl !== undefined
      ? input.avatarUrl.trim() || undefined
      : target.avatarUrl;
  const nextPoints =
    input.points !== undefined && Number.isFinite(input.points)
      ? Math.max(0, Math.round(input.points))
      : target.points;
  const delta = nextPoints - target.points;

  const updatedRanger: Ranger = {
    ...target,
    name: nextName,
    wing: nextWing,
    batch: nextBatch,
    avatarUrl: nextAvatar,
    points: nextPoints,
    updatedAt: now,
  };

  const nextRangers = [...state.rangers];
  nextRangers[index] = updatedRanger;

  const nextLogs = [...state.logs];
  if (delta !== 0) {
    nextLogs.unshift({
      id: `log-${randomUUID().slice(0, 8)}`,
      category: "ranger",
      rangerId: updatedRanger.id,
      rangerName: updatedRanger.name,
      delta,
      reason: input.reason?.trim() || "Score updated in Admin Portal",
      createdAt: now,
    });
  }

  const nextState: PersistedState = {
    ...state,
    rangers: nextRangers,
    logs: nextLogs,
  };

  const backend = await writePersistedState(nextState);
  return {
    ranger: updatedRanger,
    snapshot: buildSnapshot(nextState, backend),
  };
}

export async function deleteRanger(
  id: string
): Promise<LeaderboardSnapshot | null> {
  const { state } = await readPersistedState();
  const exists = state.rangers.some((r) => r.id === id);
  if (!exists) return null;

  const nextCheers = { ...(state.cheers ?? {}) };
  delete nextCheers[id];

  const nextState: PersistedState = {
    ...state,
    rangers: state.rangers.filter((r) => r.id !== id),
    logs: state.logs.filter((l) => l.rangerId !== id),
    cheers: nextCheers,
  };

  const backend = await writePersistedState(nextState);
  return buildSnapshot(nextState, backend);
}

export async function addBuira(input: {
  name: string;
  wing: string;
  batch?: string;
  points?: number;
  note?: string;
}): Promise<{ buira: BuiraEntry; snapshot: LeaderboardSnapshot }> {
  const { state } = await readPersistedState();
  const now = new Date().toISOString();
  const cleanName = input.name.trim();
  const cleanWing = input.wing.trim() || "Photography";
  const cleanBatch = (input.batch ?? "").trim();
  const initialPoints = Number.isFinite(input.points)
    ? Math.max(0, Math.round(Number(input.points)))
    : 0;
  const cleanNote =
    input.note?.trim() || "Nominated for Buira of the Month";

  const newBuira: BuiraEntry = {
    id: `bui-${randomUUID().slice(0, 8)}`,
    name: cleanName,
    wing: cleanWing,
    batch: cleanBatch,
    points: initialPoints,
    note: cleanNote,
    createdAt: now,
    updatedAt: now,
  };

  const nextLogs: PointLog[] = [...state.logs];
  if (initialPoints > 0) {
    nextLogs.unshift({
      id: `log-${randomUUID().slice(0, 8)}`,
      category: "buira",
      rangerId: newBuira.id,
      rangerName: `${newBuira.name} (Buira)`,
      delta: initialPoints,
      reason: cleanNote,
      createdAt: now,
    });
  }

  const nextState: PersistedState = {
    ...state,
    buiras: [...(state.buiras ?? []), newBuira],
    logs: nextLogs,
  };

  const backend = await writePersistedState(nextState);
  return {
    buira: newBuira,
    snapshot: buildSnapshot(nextState, backend),
  };
}

export async function adjustBuiraPoints(input: {
  id: string;
  delta: number;
  reason?: string;
}): Promise<{ buira: BuiraEntry; snapshot: LeaderboardSnapshot } | null> {
  const { state } = await readPersistedState();
  const currentBuiras = state.buiras ?? [];
  const index = currentBuiras.findIndex((b) => b.id === input.id);
  if (index === -1) return null;

  const target = currentBuiras[index];
  const now = new Date().toISOString();
  const cleanDelta = Math.round(input.delta);
  const nextPoints = Math.max(0, target.points + cleanDelta);
  const actualDelta = nextPoints - target.points;

  const updatedBuira: BuiraEntry = {
    ...target,
    points: nextPoints,
    note: input.reason?.trim() || target.note,
    updatedAt: now,
  };

  const nextBuiras = [...currentBuiras];
  nextBuiras[index] = updatedBuira;

  const nextLogs: PointLog[] = [
    {
      id: `log-${randomUUID().slice(0, 8)}`,
      category: "buira",
      rangerId: updatedBuira.id,
      rangerName: `${updatedBuira.name} (Buira)`,
      delta: actualDelta,
      reason:
        input.reason?.trim() ||
        (actualDelta >= 0
          ? "Buira points awarded by Admin"
          : "Buira points adjusted by Admin"),
      createdAt: now,
    },
    ...state.logs,
  ];

  const nextState: PersistedState = {
    ...state,
    buiras: nextBuiras,
    logs: nextLogs,
  };

  const backend = await writePersistedState(nextState);
  return {
    buira: updatedBuira,
    snapshot: buildSnapshot(nextState, backend),
  };
}

export async function updateBuiraDetails(input: {
  id: string;
  name?: string;
  wing?: string;
  batch?: string;
  points?: number;
  note?: string;
}): Promise<{ buira: BuiraEntry; snapshot: LeaderboardSnapshot } | null> {
  const { state } = await readPersistedState();
  const currentBuiras = state.buiras ?? [];
  const index = currentBuiras.findIndex((b) => b.id === input.id);
  if (index === -1) return null;

  const target = currentBuiras[index];
  const now = new Date().toISOString();
  const nextName = input.name?.trim() ? input.name.trim() : target.name;
  const nextWing = input.wing?.trim() ? input.wing.trim() : target.wing;
  const nextBatch =
    input.batch !== undefined ? input.batch.trim() : target.batch;
  const nextNote =
    input.note !== undefined && input.note.trim() ? input.note.trim() : target.note;
  const nextPoints =
    input.points !== undefined && Number.isFinite(input.points)
      ? Math.max(0, Math.round(input.points))
      : target.points;
  const delta = nextPoints - target.points;

  const updatedBuira: BuiraEntry = {
    ...target,
    name: nextName,
    wing: nextWing,
    batch: nextBatch,
    points: nextPoints,
    note: nextNote,
    updatedAt: now,
  };

  const nextBuiras = [...currentBuiras];
  nextBuiras[index] = updatedBuira;

  const nextLogs = [...state.logs];
  if (delta !== 0) {
    nextLogs.unshift({
      id: `log-${randomUUID().slice(0, 8)}`,
      category: "buira",
      rangerId: updatedBuira.id,
      rangerName: `${updatedBuira.name} (Buira)`,
      delta,
      reason: nextNote,
      createdAt: now,
    });
  }

  const nextState: PersistedState = {
    ...state,
    buiras: nextBuiras,
    logs: nextLogs,
  };

  const backend = await writePersistedState(nextState);
  return {
    buira: updatedBuira,
    snapshot: buildSnapshot(nextState, backend),
  };
}

export async function deleteBuira(
  id: string
): Promise<LeaderboardSnapshot | null> {
  const { state } = await readPersistedState();
  const currentBuiras = state.buiras ?? [];
  if (!currentBuiras.some((b) => b.id === id)) return null;

  const nextCheers = { ...(state.cheers ?? {}) };
  delete nextCheers[id];

  const nextState: PersistedState = {
    ...state,
    buiras: currentBuiras.filter((b) => b.id !== id),
    logs: state.logs.filter((l) => l.rangerId !== id),
    cheers: nextCheers,
  };

  const backend = await writePersistedState(nextState);
  return buildSnapshot(nextState, backend);
}

export async function updateLeaderboardConfig(input: {
  cycleTitle?: string;
  subtitle?: string;
  buiraSubtitle?: string;
  resetAllPoints?: boolean;
}): Promise<LeaderboardSnapshot> {
  const { state } = await readPersistedState();
  const now = new Date().toISOString();

  const nextConfig = {
    cycleTitle: input.cycleTitle?.trim() || state.config.cycleTitle,
    subtitle: input.subtitle?.trim() || state.config.subtitle,
    buiraSubtitle:
      input.buiraSubtitle?.trim() ||
      state.config.buiraSubtitle ||
      "Celebrating the legendary seniors, tireless veterans, and iconic Pixels moments of the month.",
    updatedAt: now,
  };

  let nextRangers = state.rangers;
  let nextBuiras = state.buiras ?? [];
  let nextLogs = state.logs;
  let nextCheers = state.cheers ?? {};

  if (input.resetAllPoints) {
    nextRangers = state.rangers.map((r) => ({
      ...r,
      points: 0,
      updatedAt: now,
    }));
    nextBuiras = nextBuiras.map((b) => ({
      ...b,
      points: 0,
      updatedAt: now,
    }));
    nextCheers = {};
    nextLogs = [
      {
        id: `log-${randomUUID().slice(0, 8)}`,
        rangerId: "system",
        rangerName: "All Rangers & Buiras",
        delta: 0,
        reason: `New cycle started (${nextConfig.cycleTitle})`,
        createdAt: now,
      },
    ];
  }

  const nextState: PersistedState = {
    ...state,
    config: nextConfig,
    rangers: nextRangers,
    buiras: nextBuiras,
    logs: nextLogs,
    cheers: nextCheers,
  };

  const backend = await writePersistedState(nextState);
  return buildSnapshot(nextState, backend);
}

export async function bulkAdjustRangers(input: {
  ids: string[];
  delta: number;
  reason?: string;
}): Promise<{ updatedCount: number; snapshot: LeaderboardSnapshot }> {
  const { state } = await readPersistedState();
  const idSet = new Set(input.ids);
  const now = new Date().toISOString();
  const cleanDelta = Math.round(input.delta);
  const cleanReason =
    input.reason?.trim() ||
    (cleanDelta >= 0
      ? "Bulk Event Drop awarded by Admin"
      : "Bulk adjustment by Admin");

  const newLogs: PointLog[] = [];
  let updatedCount = 0;

  const nextRangers = state.rangers.map((ranger) => {
    if (!idSet.has(ranger.id)) return ranger;
    const nextPoints = Math.max(0, ranger.points + cleanDelta);
    const actualDelta = nextPoints - ranger.points;
    updatedCount += 1;
    newLogs.push({
      id: `log-${randomUUID().slice(0, 8)}`,
      category: "ranger",
      rangerId: ranger.id,
      rangerName: ranger.name,
      delta: actualDelta,
      reason: cleanReason,
      createdAt: now,
    });
    return {
      ...ranger,
      points: nextPoints,
      updatedAt: now,
    };
  });

  if (updatedCount === 0) {
    return {
      updatedCount: 0,
      snapshot: buildSnapshot(state, detectBackend()),
    };
  }

  const nextState: PersistedState = {
    ...state,
    rangers: nextRangers,
    logs: [...newLogs, ...state.logs],
  };

  const backend = await writePersistedState(nextState);
  return {
    updatedCount,
    snapshot: buildSnapshot(nextState, backend),
  };
}

export async function addCheerToEntry(id: string): Promise<{
  id: string;
  count: number;
  cheers: Record<string, number>;
  persisted: boolean;
} | null> {
  const { state, backend } = await readPersistedState();
  const exists =
    state.rangers.some((r) => r.id === id) ||
    (state.buiras ?? []).some((b) => b.id === id);
  if (!exists) return null;

  const nextCheers = { ...(state.cheers ?? {}) };
  const nextCount = (nextCheers[id] ?? 0) + 1;
  nextCheers[id] = nextCount;

  if (backend === "memory-readonly") {
    return { id, count: nextCount, cheers: nextCheers, persisted: false };
  }

  const nextState: PersistedState = {
    ...state,
    cheers: nextCheers,
  };
  await writePersistedState(nextState);
  return { id, count: nextCount, cheers: nextCheers, persisted: true };
}

export async function castPredictionVote(id: string): Promise<{
  id: string;
  count: number;
  predictions: Record<string, number>;
  persisted: boolean;
} | null> {
  const { state, backend } = await readPersistedState();
  const exists =
    state.rangers.some((r) => r.id === id) ||
    (state.buiras ?? []).some((b) => b.id === id);
  if (!exists) return null;

  const nextPredictions = { ...(state.predictions ?? {}) };
  const nextCount = (nextPredictions[id] ?? 0) + 1;
  nextPredictions[id] = nextCount;

  if (backend === "memory-readonly") {
    return {
      id,
      count: nextCount,
      predictions: nextPredictions,
      persisted: false,
    };
  }

  const nextState: PersistedState = {
    ...state,
    predictions: nextPredictions,
  };
  await writePersistedState(nextState);
  return {
    id,
    count: nextCount,
    predictions: nextPredictions,
    persisted: true,
  };
}
