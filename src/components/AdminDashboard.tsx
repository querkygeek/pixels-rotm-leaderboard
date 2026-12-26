"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle,
  Crown,
  Database,
  DownloadSimple,
  Lightning,
  MagnifyingGlass,
  Medal,
  PencilSimple,
  Plus,
  SignOut,
  SlidersHorizontal,
  Trash,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { formatRelativeTime } from "@/lib/format";
import {
  CLUB_WINGS,
  type BuiraEntry,
  type LeaderboardSnapshot,
  type Ranger,
} from "@/lib/types";
import { PixelsBrandMark } from "./PixelsBrandMark";
import { ThemeToggle } from "./ThemeToggle";

interface AdminDashboardProps {
  initialData: LeaderboardSnapshot;
}

type CategoryTab = "ranger" | "buira";
type EditableEntry =
  | { kind: "ranger"; item: Ranger }
  | { kind: "buira"; item: BuiraEntry };

const QUICK_DELTAS = [10, 25, 50, -10] as const;

export function AdminDashboard({ initialData }: AdminDashboardProps) {
  const router = useRouter();
  const [data, setData] = useState<LeaderboardSnapshot>(initialData);
  const [activeTab, setActiveTab] = useState<CategoryTab>("ranger");
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [newWing, setNewWing] = useState<string>(CLUB_WINGS[0]);
  const [newBatch, setNewBatch] = useState("");
  const [newPoints, setNewPoints] = useState("0");
  const [newNote, setNewNote] = useState("");
  const [addingEntry, setAddingEntry] = useState(false);

  const [awardReason, setAwardReason] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [customDeltaById, setCustomDeltaById] = useState<Record<string, string>>(
    {}
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [editingEntry, setEditingEntry] = useState<EditableEntry | null>(null);
  const [editName, setEditName] = useState("");
  const [editWing, setEditWing] = useState("");
  const [editBatch, setEditBatch] = useState("");
  const [editPoints, setEditPoints] = useState("");
  const [editNote, setEditNote] = useState("");

  const [cycleTitle, setCycleTitle] = useState(initialData.config.cycleTitle);
  const [cycleSubtitle, setCycleSubtitle] = useState(
    initialData.config.subtitle
  );
  const [buiraSubtitle, setBuiraSubtitle] = useState(
    initialData.config.buiraSubtitle ??
      "Celebrating the legendary seniors, tireless veterans, and iconic Pixels moments of the month."
  );
  const [savingConfig, setSavingConfig] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [selectedBulkIds, setSelectedBulkIds] = useState<string[]>([]);
  const [bulkDelta, setBulkDelta] = useState("25");
  const [bulkReason, setBulkReason] = useState("");
  const [applyingBulk, setApplyingBulk] = useState(false);

  const isBuira = activeTab === "buira";
  const singularLabel = isBuira ? "Buira" : "Ranger";
  const pluralLabel = isBuira ? "Buiras" : "Rangers";
  const apiBase = isBuira ? "/api/admin/buiras" : "/api/admin/rangers";

  function showToast(type: "success" | "error", text: string) {
    setStatusMessage({ type, text });
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.refresh();
  }

  async function handleAddEntry(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!newName.trim() || addingEntry) return;

    setAddingEntry(true);
    setStatusMessage(null);

    try {
      const payloadBody = isBuira
        ? {
            name: newName.trim(),
            wing: newWing,
            batch: newBatch.trim(),
            points: Number(newPoints || 0),
            note: newNote.trim() || undefined,
          }
        : {
            name: newName.trim(),
            wing: newWing,
            batch: newBatch.trim(),
            points: Number(newPoints || 0),
            reason: newNote.trim() || undefined,
          };

      const res = await fetch(apiBase, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadBody),
      });
      const payload = (await res.json()) as {
        snapshot?: LeaderboardSnapshot;
        ranger?: Ranger;
        buira?: BuiraEntry;
        error?: string;
      };
      if (!res.ok || !payload.snapshot) {
        showToast("error", payload.error || `Could not add ${singularLabel}.`);
        return;
      }
      setData(payload.snapshot);
      setNewName("");
      setNewBatch("");
      setNewPoints("0");
      setNewNote("");
      const createdName =
        payload.buira?.name ?? payload.ranger?.name ?? singularLabel;
      showToast(
        "success",
        `Added ${createdName} to the live ${singularLabel} leaderboard.`
      );
    } catch {
      showToast("error", `Network error while adding ${singularLabel}.`);
    } finally {
      setAddingEntry(false);
    }
  }

  async function handleAdjustPoints(
    entry: Ranger | BuiraEntry,
    delta: number
  ) {
    if (!Number.isFinite(delta) || delta === 0) return;
    setBusyId(entry.id);
    setStatusMessage(null);

    try {
      const res = await fetch(`${apiBase}/${entry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "adjust",
          delta,
          reason: awardReason.trim() || undefined,
        }),
      });
      const payload = (await res.json()) as {
        snapshot?: LeaderboardSnapshot;
        error?: string;
      };
      if (!res.ok || !payload.snapshot) {
        showToast("error", payload.error || "Could not update points.");
        return;
      }
      setData(payload.snapshot);
      setCustomDeltaById((prev) => ({ ...prev, [entry.id]: "" }));
      showToast(
        "success",
        `Updated ${entry.name} (${delta > 0 ? `+${delta}` : delta} pts). Live leaderboard updated.`
      );
    } catch {
      showToast("error", "Network error while updating points.");
    } finally {
      setBusyId(null);
    }
  }

  function openEditModal(entry: EditableEntry) {
    setEditingEntry(entry);
    setEditName(entry.item.name);
    setEditWing(entry.item.wing);
    setEditBatch(entry.item.batch);
    setEditPoints(String(entry.item.points));
    setEditNote(entry.kind === "buira" ? entry.item.note : "");
  }

  async function handleSaveEdit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingEntry) return;

    const targetApi =
      editingEntry.kind === "buira"
        ? `/api/admin/buiras/${editingEntry.item.id}`
        : `/api/admin/rangers/${editingEntry.item.id}`;

    setBusyId(editingEntry.item.id);
    setStatusMessage(null);

    try {
      const bodyPayload =
        editingEntry.kind === "buira"
          ? {
              name: editName.trim(),
              wing: editWing,
              batch: editBatch.trim(),
              points: Number(editPoints),
              note: editNote.trim() || undefined,
            }
          : {
              name: editName.trim(),
              wing: editWing,
              batch: editBatch.trim(),
              points: Number(editPoints),
              reason: editNote.trim() || undefined,
            };

      const res = await fetch(targetApi, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyPayload),
      });
      const payload = (await res.json()) as {
        snapshot?: LeaderboardSnapshot;
        error?: string;
      };
      if (!res.ok || !payload.snapshot) {
        showToast("error", payload.error || "Failed to save changes.");
        return;
      }
      setData(payload.snapshot);
      setEditingEntry(null);
      showToast(
        "success",
        `${editingEntry.kind === "buira" ? "Buira" : "Ranger"} profile and score updated.`
      );
    } catch {
      showToast("error", "Network error while saving changes.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteEntry(id: string) {
    setBusyId(id);
    setStatusMessage(null);

    try {
      const res = await fetch(`${apiBase}/${id}`, {
        method: "DELETE",
      });
      const payload = (await res.json()) as {
        snapshot?: LeaderboardSnapshot;
        error?: string;
      };
      if (!res.ok || !payload.snapshot) {
        showToast("error", payload.error || `Failed to remove ${singularLabel}.`);
        return;
      }
      setData(payload.snapshot);
      setConfirmDeleteId(null);
      showToast("success", `${singularLabel} removed from leaderboard.`);
    } catch {
      showToast("error", `Network error while removing ${singularLabel}.`);
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveConfig(resetAllPoints = false) {
    setSavingConfig(true);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cycleTitle: cycleTitle.trim(),
          subtitle: cycleSubtitle.trim(),
          buiraSubtitle: buiraSubtitle.trim(),
          resetAllPoints,
        }),
      });
      const payload = (await res.json()) as {
        snapshot?: LeaderboardSnapshot;
        error?: string;
      };
      if (!res.ok || !payload.snapshot) {
        showToast("error", payload.error || "Failed to update cycle settings.");
        return;
      }
      setData(payload.snapshot);
      setConfirmReset(false);
      showToast(
        "success",
        resetAllPoints
          ? "Cycle reset complete. All Rangers and Buiras set to 0 points."
          : "Cycle title and descriptions updated."
      );
    } catch {
      showToast("error", "Network error while updating cycle settings.");
    } finally {
      setSavingConfig(false);
    }
  }

  function toggleBulkSelect(id: string) {
    setSelectedBulkIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleBulkDrop(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const deltaVal = Number(bulkDelta);
    if (selectedBulkIds.length === 0 || !Number.isFinite(deltaVal) || deltaVal === 0 || applyingBulk) {
      return;
    }

    setApplyingBulk(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/admin/rangers/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: selectedBulkIds,
          delta: deltaVal,
          reason: (bulkReason.trim() || awardReason.trim()) || undefined,
        }),
      });
      const payload = (await res.json()) as {
        updatedCount?: number;
        snapshot?: LeaderboardSnapshot;
        error?: string;
      };
      if (!res.ok || !payload.snapshot) {
        showToast("error", payload.error || "Could not apply bulk drop.");
        return;
      }
      setData(payload.snapshot);
      setSelectedBulkIds([]);
      setBulkReason("");
      showToast(
        "success",
        `Bulk drop applied to ${payload.updatedCount ?? 0} Rangers (${deltaVal > 0 ? `+${deltaVal}` : deltaVal} pts each).`
      );
    } catch {
      showToast("error", "Network error during bulk drop.");
    } finally {
      setApplyingBulk(false);
    }
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pixels-rotm-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportCsv() {
    const escapeCell = (val: unknown) =>
      `"${String(val ?? "").replace(/"/g, '""')}"`;

    const lines: string[] = [
      ["Section", "ID", "Name", "Wing", "Batch", "Points", "Cheers", "UpdatedAt", "NoteOrReason"].map(escapeCell).join(","),
      ...data.rangers.map((r) =>
        [
          "Ranger",
          r.id,
          r.name,
          r.wing,
          r.batch,
          r.points,
          (data.cheers ?? {})[r.id] ?? 0,
          r.updatedAt,
          "",
        ]
          .map(escapeCell)
          .join(",")
      ),
      ...data.buiras.map((b) =>
        [
          "Buira",
          b.id,
          b.name,
          b.wing,
          b.batch,
          b.points,
          (data.cheers ?? {})[b.id] ?? 0,
          b.updatedAt,
          b.note,
        ]
          .map(escapeCell)
          .join(",")
      ),
      ...data.logs.map((l) =>
        [
          "PointLog",
          l.id,
          l.rangerName,
          l.category ?? "ranger",
          "",
          l.delta,
          "",
          l.createdAt,
          l.reason,
        ]
          .map(escapeCell)
          .join(",")
      ),
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pixels-rotm-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const activeItems = isBuira ? data.buiras : data.rangers;
  const filteredEntries = activeItems.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const extra = "note" in item ? item.note.toLowerCase() : "";
    return (
      item.name.toLowerCase().includes(q) ||
      item.wing.toLowerCase().includes(q) ||
      item.batch.toLowerCase().includes(q) ||
      extra.includes(q)
    );
  });

  const backendLabel =
    data.storageBackend === "neon"
      ? "Neon Postgres"
      : data.storageBackend === "upstash"
        ? "Upstash Redis"
        : data.storageBackend === "vercel-blob"
          ? "Vercel Blob"
          : data.storageBackend === "local-file"
            ? "Local JSON File"
            : "Read-Only Fallback";

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 rounded-2xl border border-[#EAE3D8] bg-white/90 px-4 shadow-[0_4px_20px_rgba(31,29,26,0.06)] backdrop-blur-md dark:border-white/10 dark:bg-[#1C192A]/90 sm:px-5">
          <div className="flex items-center gap-3">
            <PixelsBrandMark />
            <span className="hidden rounded-full bg-[#FFEBE4] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#C94426] dark:bg-[#E55B3C]/20 dark:text-[#F7967D] sm:inline-flex">
              Admin Portal
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 text-xs font-semibold text-[#1F1D1A] transition-[transform,background-color] duration-150 ease-out hover:bg-white active:scale-[0.97] dark:border-white/15 dark:bg-[#262238] dark:text-[#F8F5EF] sm:text-sm"
            >
              <ArrowLeft size={15} weight="bold" />
              <span>Public Leaderboard</span>
            </Link>
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E4DDD2] bg-white px-3 text-xs font-semibold text-[#4A453E] transition-[transform,border-color,color] duration-150 ease-out hover:border-red-500/40 hover:text-red-600 active:scale-[0.97] dark:border-white/15 dark:bg-[#262238] dark:text-[#D4CEC4] dark:hover:text-red-400 sm:text-sm"
            >
              <SignOut size={15} weight="bold" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        {!data.persistenceConfigured ? (
          <div className="flex items-start gap-3 rounded-2xl border border-[#F4C4AD] bg-[#FFF4EE] p-4 text-sm text-[#8C2D18] dark:border-[#E55B3C]/40 dark:bg-[#E55B3C]/15 dark:text-[#F7B6A5]">
            <WarningCircle
              size={20}
              weight="fill"
              className="mt-0.5 shrink-0 text-[#E55B3C]"
            />
            <div>
              <p className="font-semibold">
                Cloud database not connected yet on Vercel
              </p>
              <p className="mt-1 text-xs leading-relaxed">
                In Vercel Dashboard, open your project -&gt;{" "}
                <strong>Storage / Marketplace</strong> and connect Vercel Blob,
                Neon Postgres, or Upstash Redis, then redeploy so Admin Portal
                edits save permanently.
              </p>
            </div>
          </div>
        ) : (
          <div className="passion-card-shadow flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EAE3D8] bg-white px-4 py-3 text-xs dark:border-white/10 dark:bg-[#1E1B2C]">
            <div className="flex items-center gap-2 text-[#4A453E] dark:text-[#D4CEC4]">
              <Database size={16} className="text-[#E55B3C]" weight="bold" />
              <span>
                Storage backend: <strong>{backendLabel}</strong>
              </span>
            </div>
            <span className="font-mono text-[#7C756B] dark:text-[#9890A6]">
              {data.rangers.length} Rangers, {data.buiras.length} Buiras -
              Changes sync immediately to /
            </span>
          </div>
        )}

        {/* Admin Live Preview Mini-Stats Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="passion-card-shadow rounded-2xl border border-[#EAE3D8] bg-white px-4 py-3 dark:border-white/10 dark:bg-[#1E1B2C]">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7C756B]">
              Active Rangers
            </p>
            <p className="mt-0.5 font-mono text-xl font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
              {data.rangers.length}
            </p>
          </div>
          <div className="passion-card-shadow rounded-2xl border border-[#EAE3D8] bg-white px-4 py-3 dark:border-white/10 dark:bg-[#1E1B2C]">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7C756B]">
              Total Club Pts
            </p>
            <p className="mt-0.5 font-mono text-xl font-bold text-[#E55B3C]">
              {data.rangers.reduce((sum, r) => sum + r.points, 0)}
            </p>
          </div>
          <div className="passion-card-shadow rounded-2xl border border-[#EAE3D8] bg-white px-4 py-3 dark:border-white/10 dark:bg-[#1E1B2C]">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7C756B]">
              Club Cheers
            </p>
            <p className="mt-0.5 font-mono text-xl font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
              {Object.values(data.cheers ?? {}).reduce((s, c) => s + c, 0)}
            </p>
          </div>
          <div className="passion-card-shadow rounded-2xl border border-[#EAE3D8] bg-white px-4 py-3 dark:border-white/10 dark:bg-[#1E1B2C]">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7C756B]">
              Current #1
            </p>
            <p className="mt-0.5 truncate font-[family-name:var(--font-display)] text-base font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
              {data.rangers[0]?.name ?? "None"}
            </p>
          </div>
        </div>

        {/* Category Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab("ranger");
              setConfirmDeleteId(null);
              setSearchQuery("");
            }}
            className={`inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-[transform,background-color,color] duration-150 ease-out active:scale-[0.98] ${
              activeTab === "ranger"
                ? "bg-[#1F1D1A] text-white dark:bg-[#E55B3C]"
                : "border border-[#E4DDD2] bg-white text-[#4A453E] hover:border-[#CFC5B6] dark:border-white/15 dark:bg-[#1E1B2C] dark:text-[#D4CEC4]"
            }`}
          >
            <Crown size={15} weight="bold" />
            <span>Ranger of the Month ({data.rangers.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("buira");
              setConfirmDeleteId(null);
              setSearchQuery("");
            }}
            className={`inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-[transform,background-color,color] duration-150 ease-out active:scale-[0.98] ${
              activeTab === "buira"
                ? "bg-[#1F1D1A] text-white dark:bg-[#E55B3C]"
                : "border border-[#E4DDD2] bg-white text-[#4A453E] hover:border-[#CFC5B6] dark:border-white/15 dark:bg-[#1E1B2C] dark:text-[#D4CEC4]"
            }`}
          >
            <Medal size={15} weight="bold" />
            <span>Buira of the Month ({data.buiras.length})</span>
          </button>
        </div>

        {statusMessage ? (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium ${
              statusMessage.type === "success"
                ? "border-[#BBE5CB] bg-[#EAF7EF] text-[#155C34] dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200"
                : "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300"
            }`}
          >
            <div className="flex items-center gap-2">
              {statusMessage.type === "success" ? (
                <CheckCircle size={18} weight="fill" className="text-[#1D7A46]" />
              ) : (
                <WarningCircle size={18} weight="fill" className="text-red-500" />
              )}
              <span>{statusMessage.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              aria-label="Dismiss notification"
              className="text-current opacity-70 hover:opacity-100"
            >
              <X size={16} />
            </button>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-4">
            <section className="passion-card-shadow rounded-3xl border border-[#EAE3D8] bg-white p-6 dark:border-white/10 dark:bg-[#1E1B2C]">
              <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
                Add {singularLabel}
              </h2>
              <p className="mt-1 text-xs text-[#615A52] dark:text-[#B8B0C4]">
                {isBuira
                  ? "Add a Buira of the Month nominee or winner to the live section."
                  : "Add a new Pixels Club member to the Ranger of the Month roster."}
              </p>

              <form onSubmit={handleAddEntry} className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="entry-name"
                    className="block text-xs font-semibold text-[#1F1D1A] dark:text-[#E7E1F2]"
                  >
                    Full Name
                  </label>
                  <input
                    id="entry-name"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder={
                      isBuira ? "e.g. Sourav Debnath" : "e.g. Debashis Saha"
                    }
                    className="h-10 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 text-sm text-[#1F1D1A] placeholder:text-[#7C756B] focus:border-[#E55B3C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="entry-wing"
                      className="block text-xs font-semibold text-[#1F1D1A] dark:text-[#E7E1F2]"
                    >
                      Club Wing
                    </label>
                    <select
                      id="entry-wing"
                      value={newWing}
                      onChange={(e) => setNewWing(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-2.5 text-sm text-[#1F1D1A] focus:border-[#E55B3C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF]"
                    >
                      {CLUB_WINGS.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="entry-batch"
                      className="block text-xs font-semibold text-[#1F1D1A] dark:text-[#E7E1F2]"
                    >
                      Batch (Optional)
                    </label>
                    <input
                      id="entry-batch"
                      value={newBatch}
                      onChange={(e) => setNewBatch(e.target.value)}
                      placeholder="e.g. 2026"
                      className="h-10 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 text-sm text-[#1F1D1A] placeholder:text-[#7C756B] focus:border-[#E55B3C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="entry-points"
                    className="block text-xs font-semibold text-[#1F1D1A] dark:text-[#E7E1F2]"
                  >
                    Starting Points
                  </label>
                  <input
                    id="entry-points"
                    type="number"
                    min={0}
                    value={newPoints}
                    onChange={(e) => setNewPoints(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 font-mono text-sm text-[#1F1D1A] focus:border-[#E55B3C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="entry-note"
                    className="block text-xs font-semibold text-[#1F1D1A] dark:text-[#E7E1F2]"
                  >
                    {isBuira ? "Citation / Moment Note" : "Note (Optional)"}
                  </label>
                  <input
                    id="entry-note"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder={
                      isBuira
                        ? "e.g. 48-hour aftermovie edit marathon"
                        : "Initial award note"
                    }
                    className="h-10 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 text-sm text-[#1F1D1A] placeholder:text-[#7C756B] focus:border-[#E55B3C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={addingEntry}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-t from-[#26231F] to-[#3B3732] px-4 text-sm font-semibold text-[#FAF7F2] shadow-sm transition-[transform,opacity] duration-150 ease-out hover:opacity-95 active:scale-[0.98] disabled:opacity-50 dark:from-[#E55B3C] dark:to-[#F07356] dark:text-white"
                >
                  <Plus size={16} weight="bold" />
                  <span>
                    {addingEntry ? "Adding..." : `Add ${singularLabel}`}
                  </span>
                </button>
              </form>
            </section>

            <section className="passion-card-shadow rounded-3xl border border-[#EAE3D8] bg-white p-6 dark:border-white/10 dark:bg-[#1E1B2C]">
              <div className="flex items-center gap-2">
                <SlidersHorizontal
                  size={18}
                  weight="bold"
                  className="text-[#E55B3C]"
                />
                <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
                  Cycle Settings
                </h2>
              </div>

              <div className="mt-4 space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="cycle-title"
                    className="block text-xs font-semibold text-[#1F1D1A] dark:text-[#E7E1F2]"
                  >
                    Active Month / Cycle Label
                  </label>
                  <input
                    id="cycle-title"
                    value={cycleTitle}
                    onChange={(e) => setCycleTitle(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 text-sm text-[#1F1D1A] focus:border-[#E55B3C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="cycle-subtitle"
                    className="block text-xs font-semibold text-[#1F1D1A] dark:text-[#E7E1F2]"
                  >
                    Ranger Section Subtitle
                  </label>
                  <textarea
                    id="cycle-subtitle"
                    rows={2}
                    value={cycleSubtitle}
                    onChange={(e) => setCycleSubtitle(e.target.value)}
                    className="w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] p-3 text-sm text-[#1F1D1A] focus:border-[#E55B3C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="buira-subtitle"
                    className="block text-xs font-semibold text-[#1F1D1A] dark:text-[#E7E1F2]"
                  >
                    Buira Section Subtitle
                  </label>
                  <textarea
                    id="buira-subtitle"
                    rows={2}
                    value={buiraSubtitle}
                    onChange={(e) => setBuiraSubtitle(e.target.value)}
                    className="w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] p-3 text-sm text-[#1F1D1A] focus:border-[#E55B3C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF]"
                  />
                </div>

                <button
                  type="button"
                  disabled={savingConfig}
                  onClick={() => void handleSaveConfig(false)}
                  className="inline-flex h-10 w-full items-center justify-center whitespace-nowrap rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-4 text-sm font-semibold text-[#1F1D1A] transition-[transform,background-color] duration-150 ease-out hover:bg-white active:scale-[0.98] disabled:opacity-50 dark:border-white/15 dark:bg-[#262238] dark:text-[#F8F5EF]"
                >
                  Save Cycle Info
                </button>

                <div className="grid grid-cols-2 gap-2 border-t border-[#EFE9DF] pt-4 dark:border-white/10">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 text-xs font-semibold text-[#1F1D1A] hover:bg-white dark:border-white/15 dark:bg-[#262238] dark:text-[#F8F5EF]"
                  >
                    <DownloadSimple size={14} weight="bold" />
                    <span>Export CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 text-xs font-semibold text-[#1F1D1A] hover:bg-white dark:border-white/15 dark:bg-[#262238] dark:text-[#F8F5EF]"
                  >
                    <DownloadSimple size={14} weight="bold" />
                    <span>Backup JSON</span>
                  </button>
                </div>

                <div className="border-t border-[#EFE9DF] pt-4 dark:border-white/10">
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex h-9 w-full items-center justify-center whitespace-nowrap rounded-xl border border-red-500/30 px-3 text-xs font-semibold text-red-600 transition-colors hover:bg-red-500/10 dark:text-red-400"
                    >
                      Start New Month (Reset All Points to 0)
                    </button>
                  ) : (
                    <div className="space-y-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3">
                      <p className="text-xs font-medium text-red-700 dark:text-red-300">
                        Reset all Rangers and Buiras to 0 points for a new
                        month?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={savingConfig}
                          onClick={() => void handleSaveConfig(true)}
                          className="h-8 flex-1 rounded-lg bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-500"
                        >
                          Confirm Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="h-8 flex-1 rounded-lg border border-[#E4DDD2] bg-white px-3 text-xs font-semibold text-[#4A453E] dark:border-white/15 dark:bg-[#262238] dark:text-[#D4CEC4]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>

          <div className="space-y-5 lg:col-span-8">
            <section className="passion-card-shadow rounded-3xl border border-[#EAE3D8] bg-white p-6 dark:border-white/10 dark:bg-[#1E1B2C]">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
                    Manage {pluralLabel} &amp; Points
                  </h2>
                  <p className="mt-1 text-xs text-[#615A52] dark:text-[#B8B0C4]">
                    Updates apply immediately to the live public leaderboard.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <MagnifyingGlass
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7C756B]"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Filter ${pluralLabel}...`}
                    aria-label={`Filter ${pluralLabel}`}
                    className="h-9 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] pl-9 pr-3 text-sm text-[#1F1D1A] placeholder:text-[#7C756B] focus:border-[#E55B3C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF]"
                  />
                </div>
              </div>

              <div className="mt-5 space-y-1.5 rounded-2xl border border-[#EFE9DF] bg-[#FAF7F2] p-3.5 dark:border-white/10 dark:bg-[#151221]">
                <label
                  htmlFor="award-reason"
                  className="block text-xs font-semibold text-[#1F1D1A] dark:text-[#E7E1F2]"
                >
                  Activity / Reason for Next Point Update (Optional)
                </label>
                <input
                  id="award-reason"
                  value={awardReason}
                  onChange={(e) => setAwardReason(e.target.value)}
                  placeholder={
                    isBuira
                      ? "e.g. Iconic Fest Overnight Edit, Club Room Mentor"
                      : "e.g. Moksha Event Coverage, Workshop Poster Design"
                  }
                  className="h-9 w-full rounded-xl border border-[#E4DDD2] bg-white px-3 text-sm text-[#1F1D1A] placeholder:text-[#7C756B] focus:border-[#E55B3C] focus:outline-none dark:border-white/15 dark:bg-[#1E1B2C] dark:text-[#F8F5EF]"
                />
              </div>

              {!isBuira && filteredEntries.length > 0 ? (
                <div className="mt-4 rounded-2xl border border-[#F4C4AD] bg-[#FFF8F3] p-3.5 dark:border-[#E55B3C]/35 dark:bg-[#251D2A]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#C94426] dark:text-[#F7967D]">
                      <Lightning size={14} weight="fill" />
                      <span>
                        Bulk Event Drop ({selectedBulkIds.length} selected)
                      </span>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedBulkIds(filteredEntries.map((r) => r.id))
                        }
                        className="font-mono text-[11px] font-semibold text-[#4A453E] underline-offset-2 hover:underline dark:text-[#D4CEC4]"
                      >
                        Select Visible
                      </button>
                      {selectedBulkIds.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => setSelectedBulkIds([])}
                          className="font-mono text-[11px] font-semibold text-[#7C756B] hover:underline"
                        >
                          Clear
                        </button>
                      ) : null}
                    </div>
                  </div>
                  {selectedBulkIds.length > 0 ? (
                    <form
                      onSubmit={handleBulkDrop}
                      className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center"
                    >
                      <input
                        type="number"
                        value={bulkDelta}
                        onChange={(e) => setBulkDelta(e.target.value)}
                        placeholder="+25"
                        aria-label="Bulk drop points"
                        className="h-9 w-full rounded-xl border border-[#E4DDD2] bg-white px-3 font-mono text-sm text-[#1F1D1A] focus:border-[#E55B3C] focus:outline-none dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF] sm:w-24"
                      />
                      <input
                        type="text"
                        value={bulkReason}
                        onChange={(e) => setBulkReason(e.target.value)}
                        placeholder="Event reason (e.g. Winter Fest Coverage)"
                        aria-label="Bulk drop reason"
                        className="h-9 flex-1 rounded-xl border border-[#E4DDD2] bg-white px-3 text-sm text-[#1F1D1A] placeholder:text-[#7C756B] focus:border-[#E55B3C] focus:outline-none dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF]"
                      />
                      <button
                        type="submit"
                        disabled={applyingBulk || Number(bulkDelta) === 0}
                        className="h-9 whitespace-nowrap rounded-xl bg-[#E55B3C] px-4 text-xs font-bold text-white transition-opacity hover:opacity-95 disabled:opacity-50"
                      >
                        {applyingBulk
                          ? "Applying..."
                          : `Award ${selectedBulkIds.length} Rangers`}
                      </button>
                    </form>
                  ) : null}
                </div>
              ) : null}

              <div className="mt-5 space-y-3">
                {filteredEntries.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#7C756B] dark:text-[#9890A6]">
                    No {pluralLabel} match your filter. Add one using the form.
                  </p>
                ) : (
                  filteredEntries.map((entry, idx) => {
                    const isBusy = busyId === entry.id;
                    const customDelta = customDeltaById[entry.id] ?? "";
                    const isConfirmingDelete = confirmDeleteId === entry.id;
                    const buiraNote = "note" in entry ? entry.note : "";

                    return (
                      <div
                        key={entry.id}
                        className="rounded-2xl border border-[#EFE9DF] bg-[#FDFBF7] p-4 dark:border-white/10 dark:bg-[#151221]"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2.5">
                              {!isBuira ? (
                                <input
                                  type="checkbox"
                                  checked={selectedBulkIds.includes(entry.id)}
                                  onChange={() => toggleBulkSelect(entry.id)}
                                  aria-label={`Select ${entry.name} for bulk drop`}
                                  className="h-4 w-4 rounded border-[#CFC5B6] accent-[#E55B3C]"
                                />
                              ) : null}
                              <span className="inline-flex h-6 min-w-8 items-center justify-center rounded-lg bg-[#EFE9DF] px-1.5 font-mono text-xs font-bold tabular-nums text-[#4A453E] dark:bg-white/10 dark:text-[#E7E1F2]">
                                #{idx + 1}
                              </span>
                              <p className="truncate text-base font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                                {entry.name}
                              </p>
                            </div>
                            <p className="mt-1 text-xs text-[#615A52] dark:text-[#B8B0C4]">
                              {entry.wing}
                              {entry.batch ? ` - Batch ${entry.batch}` : ""} -
                              Updated {formatRelativeTime(entry.updatedAt)}
                            </p>
                            {buiraNote ? (
                              <p className="mt-1 text-xs text-[#4A453E] dark:text-[#D4CEC4]">
                                {buiraNote}
                              </p>
                            ) : null}
                          </div>

                          <div className="flex items-center justify-between gap-3 sm:justify-end">
                            <span className="font-mono text-xl font-bold tabular-nums text-[#E55B3C] dark:text-[#F27A5E]">
                              {entry.points}{" "}
                              <span className="text-xs font-medium text-[#7C756B]">
                                pts
                              </span>
                            </span>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  openEditModal(
                                    isBuira
                                      ? {
                                          kind: "buira",
                                          item: entry as BuiraEntry,
                                        }
                                      : {
                                          kind: "ranger",
                                          item: entry as Ranger,
                                        }
                                  )
                                }
                                aria-label={`Edit ${entry.name}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E4DDD2] bg-white text-[#4A453E] hover:border-[#CFC5B6] hover:text-[#1F1D1A] dark:border-white/15 dark:bg-[#1E1B2C] dark:text-[#D4CEC4] dark:hover:text-white"
                              >
                                <PencilSimple size={15} weight="bold" />
                              </button>

                              {!isConfirmingDelete ? (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(entry.id)}
                                  aria-label={`Remove ${entry.name}`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E4DDD2] bg-white text-[#4A453E] hover:border-red-500/50 hover:text-red-600 dark:border-white/15 dark:bg-[#1E1B2C] dark:text-[#D4CEC4] dark:hover:text-red-400"
                                >
                                  <Trash size={15} weight="bold" />
                                </button>
                              ) : (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      void handleDeleteEntry(entry.id)
                                    }
                                    className="h-8 rounded-lg bg-red-600 px-2.5 text-xs font-semibold text-white hover:bg-red-500"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="h-8 rounded-lg border border-[#E4DDD2] bg-white px-2 text-xs font-medium text-[#4A453E] dark:border-white/15 dark:bg-[#1E1B2C] dark:text-[#D4CEC4]"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[#EFE9DF] pt-3 dark:border-white/10">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {QUICK_DELTAS.map((delta) => (
                              <button
                                key={delta}
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleAdjustPoints(entry, delta)
                                }
                                className={`h-8 rounded-full px-3 font-mono text-xs font-bold tabular-nums transition-[transform,background-color] duration-150 ease-out active:scale-[0.96] disabled:opacity-50 ${
                                  delta > 0
                                    ? "bg-[#FFEBE4] text-[#C94426] hover:bg-[#FFD8CA] dark:bg-[#E55B3C]/20 dark:text-[#F7967D]"
                                    : "bg-[#EFE9DF] text-[#4A453E] hover:bg-[#E4DDD2] dark:bg-white/10 dark:text-[#D4CEC4]"
                                }`}
                              >
                                {delta > 0 ? `+${delta}` : delta}
                              </button>
                            ))}
                          </div>

                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const val = Number(customDelta);
                              if (Number.isFinite(val) && val !== 0) {
                                void handleAdjustPoints(entry, val);
                              }
                            }}
                            className="ml-auto flex items-center gap-1.5"
                          >
                            <input
                              type="number"
                              value={customDelta}
                              onChange={(e) =>
                                setCustomDeltaById((prev) => ({
                                  ...prev,
                                  [entry.id]: e.target.value,
                                }))
                              }
                              placeholder="+/- pts"
                              aria-label={`Custom point delta for ${entry.name}`}
                              className="h-8 w-24 rounded-xl border border-[#E4DDD2] bg-white px-2.5 font-mono text-xs text-[#1F1D1A] placeholder:text-[#7C756B] focus:border-[#E55B3C] focus:outline-none dark:border-white/15 dark:bg-[#1E1B2C] dark:text-[#F8F5EF]"
                            />
                            <button
                              type="submit"
                              disabled={
                                isBusy ||
                                !customDelta ||
                                Number(customDelta) === 0
                              }
                              className="h-8 whitespace-nowrap rounded-xl bg-gradient-to-t from-[#26231F] to-[#3B3732] px-3 text-xs font-semibold text-[#FAF7F2] transition-[transform,opacity] duration-150 ease-out hover:opacity-95 active:scale-[0.97] disabled:opacity-40 dark:from-[#E55B3C] dark:to-[#F07356] dark:text-white"
                            >
                              Apply
                            </button>
                          </form>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </div>
        </div>
      </main>

      {editingEntry ? (
        <div
          onClick={() => setEditingEntry(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#16132B]/65 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`Edit ${editingEntry.item.name}`}
            className="w-full max-w-md rounded-3xl border border-[#EAE3D8] bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-[#1E1B2C]"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
                Edit {editingEntry.kind === "buira" ? "Buira" : "Ranger"}
              </h3>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                aria-label="Close edit dialog"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E6DFD3] text-[#615A52] dark:border-white/10 dark:text-[#B8B0C4]"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-name"
                  className="block text-xs font-semibold text-[#1F1D1A] dark:text-[#E7E1F2]"
                >
                  Full Name
                </label>
                <input
                  id="edit-name"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 text-sm text-[#1F1D1A] focus:border-[#E55B3C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="edit-wing"
                    className="block text-xs font-semibold text-[#1F1D1A] dark:text-[#E7E1F2]"
                  >
                    Club Wing
                  </label>
                  <select
                    id="edit-wing"
                    value={editWing}
                    onChange={(e) => setEditWing(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-2.5 text-sm text-[#1F1D1A] focus:border-[#E55B3C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF]"
                  >
                    {CLUB_WINGS.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="edit-batch"
                    className="block text-xs font-semibold text-[#1F1D1A] dark:text-[#E7E1F2]"
                  >
                    Batch
                  </label>
                  <input
                    id="edit-batch"
                    value={editBatch}
                    onChange={(e) => setEditBatch(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 text-sm text-[#1F1D1A] focus:border-[#E55B3C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="edit-points"
                  className="block text-xs font-semibold text-[#1F1D1A] dark:text-[#E7E1F2]"
                >
                  Exact Total Points
                </label>
                <input
                  id="edit-points"
                  type="number"
                  min={0}
                  required
                  value={editPoints}
                  onChange={(e) => setEditPoints(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 font-mono text-sm text-[#1F1D1A] focus:border-[#E55B3C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="edit-note"
                  className="block text-xs font-semibold text-[#1F1D1A] dark:text-[#E7E1F2]"
                >
                  {editingEntry.kind === "buira"
                    ? "Citation / Moment Note"
                    : "Update Note (Optional)"}
                </label>
                <input
                  id="edit-note"
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Reason or citation"
                  className="h-10 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 text-sm text-[#1F1D1A] placeholder:text-[#7C756B] focus:border-[#E55B3C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF]"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingEntry(null)}
                  className="h-10 flex-1 rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] text-sm font-semibold text-[#4A453E] dark:border-white/15 dark:bg-[#262238] dark:text-[#D4CEC4]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === editingEntry.item.id}
                  className="h-10 flex-1 rounded-xl bg-gradient-to-t from-[#26231F] to-[#3B3732] text-sm font-semibold text-[#FAF7F2] hover:opacity-95 disabled:opacity-50 dark:from-[#E55B3C] dark:to-[#F07356] dark:text-white"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
