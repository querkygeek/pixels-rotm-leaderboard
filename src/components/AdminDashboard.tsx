"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle,
  Crown,
  Database,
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
      <header className="sticky top-0 z-40 h-16 border-b border-zinc-900/10 bg-stone-100/85 backdrop-blur-md dark:border-white/10 dark:bg-zinc-950/85">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <PixelsBrandMark />
            <span className="hidden rounded-md bg-amber-500/15 px-2.5 py-1 font-mono text-xs font-semibold text-amber-700 dark:text-amber-300 sm:inline-flex">
              Admin Portal
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-300 bg-white px-3 text-xs font-semibold text-zinc-900 transition-[transform,background-color] duration-150 ease-out hover:bg-zinc-50 active:scale-[0.97] dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 sm:text-sm"
            >
              <ArrowLeft size={15} weight="bold" />
              <span>Public Leaderboard</span>
            </Link>
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-300 bg-white px-3 text-xs font-semibold text-zinc-700 transition-[transform,border-color,color] duration-150 ease-out hover:border-red-500/50 hover:text-red-600 active:scale-[0.97] dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-red-400 sm:text-sm"
            >
              <SignOut size={15} weight="bold" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {!data.persistenceConfigured ? (
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/45 bg-amber-500/10 p-4 text-sm text-amber-950 dark:text-amber-200">
            <WarningCircle
              size={20}
              weight="fill"
              className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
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
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-900/10 bg-white px-4 py-3 text-xs dark:border-white/10 dark:bg-zinc-900/75">
            <div className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
              <Database size={16} className="text-amber-500" weight="bold" />
              <span>
                Storage backend: <strong>{backendLabel}</strong>
              </span>
            </div>
            <span className="font-mono text-zinc-500 dark:text-zinc-400">
              {data.rangers.length} Rangers, {data.buiras.length} Buiras -
              Changes sync immediately to /
            </span>
          </div>
        )}

        {/* Category Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab("ranger");
              setConfirmDeleteId(null);
              setSearchQuery("");
            }}
            className={`inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition-[transform,background-color,color] duration-150 ease-out active:scale-[0.98] ${
              activeTab === "ranger"
                ? "bg-amber-500 text-zinc-950"
                : "border border-zinc-300 bg-white text-zinc-700 hover:border-zinc-400 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-300"
            }`}
          >
            <Crown size={16} weight="bold" />
            <span>Ranger of the Month ({data.rangers.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("buira");
              setConfirmDeleteId(null);
              setSearchQuery("");
            }}
            className={`inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition-[transform,background-color,color] duration-150 ease-out active:scale-[0.98] ${
              activeTab === "buira"
                ? "bg-amber-500 text-zinc-950"
                : "border border-zinc-300 bg-white text-zinc-700 hover:border-zinc-400 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-300"
            }`}
          >
            <Medal size={16} weight="bold" />
            <span>Buira of the Month ({data.buiras.length})</span>
          </button>
        </div>

        {statusMessage ? (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
              statusMessage.type === "success"
                ? "border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200"
                : "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300"
            }`}
          >
            <div className="flex items-center gap-2">
              {statusMessage.type === "success" ? (
                <CheckCircle size={18} weight="fill" className="text-amber-500" />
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
            <section className="rounded-xl border border-zinc-900/10 bg-white p-6 dark:border-white/10 dark:bg-zinc-900/80">
              <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-zinc-950 dark:text-zinc-50">
                Add {singularLabel}
              </h2>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                {isBuira
                  ? "Add a Buira of the Month nominee or winner to the live section."
                  : "Add a new Pixels Club member to the Ranger of the Month roster."}
              </p>

              <form onSubmit={handleAddEntry} className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="entry-name"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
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
                    className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="entry-wing"
                      className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                    >
                      Club Wing
                    </label>
                    <select
                      id="entry-wing"
                      value={newWing}
                      onChange={(e) => setNewWing(e.target.value)}
                      className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-2.5 text-sm text-zinc-950 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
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
                      className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                    >
                      Batch (Optional)
                    </label>
                    <input
                      id="entry-batch"
                      value={newBatch}
                      onChange={(e) => setNewBatch(e.target.value)}
                      placeholder="e.g. 2026"
                      className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="entry-points"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                  >
                    Starting Points
                  </label>
                  <input
                    id="entry-points"
                    type="number"
                    min={0}
                    value={newPoints}
                    onChange={(e) => setNewPoints(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 font-mono text-sm text-zinc-950 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="entry-note"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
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
                    className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>

                <button
                  type="submit"
                  disabled={addingEntry}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-amber-500 px-4 text-sm font-semibold text-zinc-950 transition-[transform,background-color] duration-150 ease-out hover:bg-amber-400 active:scale-[0.98] disabled:opacity-50"
                >
                  <Plus size={16} weight="bold" />
                  <span>
                    {addingEntry ? "Adding..." : `Add ${singularLabel}`}
                  </span>
                </button>
              </form>
            </section>

            <section className="rounded-xl border border-zinc-900/10 bg-white p-6 dark:border-white/10 dark:bg-zinc-900/80">
              <div className="flex items-center gap-2">
                <SlidersHorizontal
                  size={18}
                  weight="bold"
                  className="text-amber-500"
                />
                <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-zinc-950 dark:text-zinc-50">
                  Cycle Settings
                </h2>
              </div>

              <div className="mt-4 space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="cycle-title"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                  >
                    Active Month / Cycle Label
                  </label>
                  <input
                    id="cycle-title"
                    value={cycleTitle}
                    onChange={(e) => setCycleTitle(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-950 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="cycle-subtitle"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                  >
                    Ranger Section Subtitle
                  </label>
                  <textarea
                    id="cycle-subtitle"
                    rows={2}
                    value={cycleSubtitle}
                    onChange={(e) => setCycleSubtitle(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white p-3 text-sm text-zinc-950 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="buira-subtitle"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                  >
                    Buira Section Subtitle
                  </label>
                  <textarea
                    id="buira-subtitle"
                    rows={2}
                    value={buiraSubtitle}
                    onChange={(e) => setBuiraSubtitle(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white p-3 text-sm text-zinc-950 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>

                <button
                  type="button"
                  disabled={savingConfig}
                  onClick={() => void handleSaveConfig(false)}
                  className="inline-flex h-10 w-full items-center justify-center whitespace-nowrap rounded-lg border border-zinc-300 bg-zinc-950 px-4 text-sm font-semibold text-zinc-50 transition-[transform,background-color] duration-150 ease-out hover:bg-zinc-800 active:scale-[0.98] disabled:opacity-50 dark:border-white/15 dark:bg-zinc-800 dark:hover:bg-zinc-700"
                >
                  Save Cycle Info
                </button>

                <div className="border-t border-zinc-200 pt-4 dark:border-white/10">
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex h-9 w-full items-center justify-center whitespace-nowrap rounded-lg border border-red-500/30 px-3 text-xs font-semibold text-red-600 transition-colors hover:bg-red-500/10 dark:text-red-400"
                    >
                      Start New Month (Reset All Points to 0)
                    </button>
                  ) : (
                    <div className="space-y-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3">
                      <p className="text-xs font-medium text-red-700 dark:text-red-300">
                        Reset all Rangers and Buiras to 0 points for a new
                        month?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={savingConfig}
                          onClick={() => void handleSaveConfig(true)}
                          className="h-8 flex-1 rounded-md bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-500"
                        >
                          Confirm Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="h-8 flex-1 rounded-md border border-zinc-300 bg-white px-3 text-xs font-semibold text-zinc-700 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-200"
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
            <section className="rounded-xl border border-zinc-900/10 bg-white p-6 dark:border-white/10 dark:bg-zinc-900/80">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-zinc-950 dark:text-zinc-50">
                    Manage {pluralLabel} &amp; Points
                  </h2>
                  <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                    Updates apply immediately to the live public leaderboard.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <MagnifyingGlass
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Filter ${pluralLabel}...`}
                    aria-label={`Filter ${pluralLabel}`}
                    className="h-9 w-full rounded-lg border border-zinc-300 bg-white pl-9 pr-3 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>
              </div>

              <div className="mt-5 space-y-1.5 rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 dark:border-white/10 dark:bg-zinc-950/60">
                <label
                  htmlFor="award-reason"
                  className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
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
                  className="h-9 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div className="mt-5 space-y-3">
                {filteredEntries.length === 0 ? (
                  <p className="py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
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
                        className="rounded-xl border border-zinc-200/90 bg-zinc-50/60 p-4 dark:border-white/10 dark:bg-zinc-950/50"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2.5">
                              <span className="inline-flex h-6 min-w-8 items-center justify-center rounded-md bg-zinc-200 px-1.5 font-mono text-xs font-bold tabular-nums text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                                #{idx + 1}
                              </span>
                              <p className="truncate font-[family-name:var(--font-display)] text-base font-bold text-zinc-950 dark:text-zinc-50">
                                {entry.name}
                              </p>
                            </div>
                            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                              {entry.wing}
                              {entry.batch ? ` - Batch ${entry.batch}` : ""} -
                              Updated {formatRelativeTime(entry.updatedAt)}
                            </p>
                            {buiraNote ? (
                              <p className="mt-1 text-xs text-zinc-700 dark:text-zinc-300">
                                {buiraNote}
                              </p>
                            ) : null}
                          </div>

                          <div className="flex items-center justify-between gap-3 sm:justify-end">
                            <span className="font-mono text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
                              {entry.points}{" "}
                              <span className="text-xs font-medium text-zinc-500">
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
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 hover:border-amber-500/60 hover:text-zinc-950 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-white"
                              >
                                <PencilSimple size={15} weight="bold" />
                              </button>

                              {!isConfirmingDelete ? (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(entry.id)}
                                  aria-label={`Remove ${entry.name}`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 hover:border-red-500/50 hover:text-red-600 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-red-400"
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
                                    className="h-8 rounded-lg border border-zinc-300 bg-white px-2 text-xs font-medium text-zinc-700 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-300"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-zinc-200/80 pt-3 dark:border-white/10">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {QUICK_DELTAS.map((delta) => (
                              <button
                                key={delta}
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleAdjustPoints(entry, delta)
                                }
                                className={`h-8 rounded-lg px-2.5 font-mono text-xs font-semibold tabular-nums transition-[transform,background-color] duration-150 ease-out active:scale-[0.96] disabled:opacity-50 ${
                                  delta > 0
                                    ? "bg-amber-500/15 text-amber-800 hover:bg-amber-500/25 dark:text-amber-300 dark:hover:bg-amber-500/25"
                                    : "bg-zinc-200 text-zinc-700 hover:bg-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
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
                              className="h-8 w-24 rounded-lg border border-zinc-300 bg-white px-2.5 font-mono text-xs text-zinc-950 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100"
                            />
                            <button
                              type="submit"
                              disabled={
                                isBusy ||
                                !customDelta ||
                                Number(customDelta) === 0
                              }
                              className="h-8 whitespace-nowrap rounded-lg bg-zinc-950 px-3 text-xs font-semibold text-zinc-50 transition-[transform,background-color] duration-150 ease-out hover:bg-zinc-800 active:scale-[0.97] disabled:opacity-40 dark:bg-amber-500 dark:text-zinc-950 dark:hover:bg-amber-400"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`Edit ${editingEntry.item.name}`}
            className="w-full max-w-md rounded-xl border border-zinc-900/15 bg-white p-6 shadow-xl dark:border-white/15 dark:bg-zinc-900"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-[family-name:var(--font-display)] text-lg font-bold text-zinc-950 dark:text-zinc-50">
                Edit {editingEntry.kind === "buira" ? "Buira" : "Ranger"}
              </h3>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                aria-label="Close edit dialog"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-400"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-name"
                  className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                >
                  Full Name
                </label>
                <input
                  id="edit-name"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-950 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="edit-wing"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                  >
                    Club Wing
                  </label>
                  <select
                    id="edit-wing"
                    value={editWing}
                    onChange={(e) => setEditWing(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-2.5 text-sm text-zinc-950 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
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
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                  >
                    Batch
                  </label>
                  <input
                    id="edit-batch"
                    value={editBatch}
                    onChange={(e) => setEditBatch(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-950 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="edit-points"
                  className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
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
                  className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 font-mono text-sm text-zinc-950 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="edit-note"
                  className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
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
                  className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingEntry(null)}
                  className="h-10 flex-1 rounded-lg border border-zinc-300 bg-white text-sm font-semibold text-zinc-700 dark:border-white/15 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === editingEntry.item.id}
                  className="h-10 flex-1 rounded-lg bg-amber-500 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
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
