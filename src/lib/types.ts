export const CLUB_WINGS = [
  "Photography",
  "Design",
  "Video & Editing",
  "Cinematography",
  "Content & PR",
  "Tech & Web",
] as const;

export type ClubWing = (typeof CLUB_WINGS)[number];

export interface Ranger {
  id: string;
  name: string;
  wing: string;
  batch: string;
  points: number;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BuiraEntry {
  id: string;
  name: string;
  wing: string;
  batch: string;
  points: number;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface PointLog {
  id: string;
  category?: "ranger" | "buira";
  rangerId: string;
  rangerName: string;
  delta: number;
  reason: string;
  createdAt: string;
}

export interface LeaderboardConfig {
  cycleTitle: string;
  subtitle: string;
  buiraSubtitle?: string;
  updatedAt: string;
}

export interface PersistedState {
  config: LeaderboardConfig;
  rangers: Ranger[];
  buiras?: BuiraEntry[];
  logs: PointLog[];
  cheers?: Record<string, number>;
  predictions?: Record<string, number>;
  initialized: boolean;
}

export interface LeaderboardSnapshot {
  config: LeaderboardConfig;
  rangers: Ranger[];
  buiras: BuiraEntry[];
  logs: PointLog[];
  cheers: Record<string, number>;
  predictions: Record<string, number>;
  storageBackend:
    | "neon"
    | "upstash"
    | "vercel-blob"
    | "local-file"
    | "memory-readonly";
  persistenceConfigured: boolean;
}
