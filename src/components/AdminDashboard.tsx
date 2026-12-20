"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle,
  Database,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  SignOut,
  SlidersHorizontal,
  Trash,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { formatRelativeTime } from "@/lib/format";
import { CLUB_WINGS, type LeaderboardSnapshot, type Ranger } from "@/lib/types";
import { PixelsBrandMark } from "./PixelsBrandMark";
import { ThemeToggle } from "./ThemeToggle";

interface AdminDashboardProps {
  initialData: LeaderboardSnapshot;
}

const QUICK_DELTAS = [10, 25, 50, -10] as const;

export function AdminDashboard({ initialData }: AdminDashboardProps) {
  const router = useRouter();
  const [data, setData] = useState<LeaderboardSnapshot>(initialData);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Add Ranger state
  const [newName, setNewName] = useState("");
  const [newWing, setNewWing] = useState<string>(CLUB_WINGS[0]);
  const [newBatch, setNewBatch] = useState("");
  const [newPoints, setNewPoints] = useState("0");
  const [newReason, setNewReason] = useState("");
  const [addingRanger, setAddingRanger] = useState(false);

  // Quick award reason & custom delta state
  const [awardReason, setAwardReason] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [customDeltaById, setCustomDeltaById] = useState<Record<string, string>>(
    {}
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Edit Ranger modal state
  const [editingRanger, setEditingRanger] = useState<Ranger | null>(null);
  const [editName, setEditName] = useState("");
  const [editWing, setEditWing] = useState("");
  const [editBatch, setEditBatch] = useState("");
  const [editPoints, setEditPoints] = useState("");
  const [editReason, setEditReason] = useState("");

  // Cycle config state
  const [cycleTitle, setCycleTitle] = useState(initialData.config.cycleTitle);
  const [cycleSubtitle, setCycleSubtitle] = useState(initialData.config.subtitle);
  const [savingConfig, setSavingConfig] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  function showToast(type: "success" | "error", text: string) {
    setStatusMessage({ type, text });
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.refresh();
  }

  async function handleAddRanger(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!newName.trim() || addingRanger) return;

    setAddingRanger(true);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/admin/rangers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          wing: newWing,
          batch: newBatch.trim(),
          points: Number(newPoints || 0),
          reason: newReason.trim() || undefined,
        }),
      });
      const payload = (await res.json()) as {
        snapshot?: LeaderboardSnapshot;
        ranger?: Ranger;
        error?: string;
      };
      if (!res.ok || !payload.snapshot) {
        showToast("error", payload.error || "Could not add Ranger.");
        return;
      }
      setData(payload.snapshot);
      setNewName("");
      setNewBatch("");
      setNewPoints("0");
      setNewReason("");
      showToast(
        "success",
        `Added ${payload.ranger?.name ?? "Ranger"} to the live leaderboard.`
      );
    } catch {
      showToast("error", "Network error while adding Ranger.");
    } finally {
      setAddingRanger(false);
    }
  }

  async function handleAdjustPoints(ranger: Ranger, delta: number) {
    if (!Number.isFinite(delta) || delta === 0) return;
    setBusyId(ranger.id);
    setStatusMessage(null);

    try {
      const res = await fetch(`/api/admin/rangers/${ranger.id}`, {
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
      setCustomDeltaById((prev) => ({ ...prev, [ranger.id]: "" }));
      showToast(
        "success",
        `Updated ${ranger.name} (${delta > 0 ? `+${delta}` : delta} pts). Live leaderboard updated.`
      );
    } catch {
      showToast("error", "Network error while updating points.");
    } finally {
      setBusyId(null);
    }
  }

  function openEditModal(ranger: Ranger) {
    setEditingRanger(ranger);
    setEditName(ranger.name);
    setEditWing(ranger.wing);
    setEditBatch(ranger.batch);
    setEditPoints(String(ranger.points));
    setEditReason("");
  }

  async function handleSaveEdit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingRanger) return;

    setBusyId(editingRanger.id);
    setStatusMessage(null);

    try {
      const res = await fetch(`/api/admin/rangers/${editingRanger.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          wing: editWing,
          batch: editBatch.trim(),
          points: Number(editPoints),
          reason: editReason.trim() || undefined,
        }),
      });
      const payload = (await res.json()) as {
        snapshot?: LeaderboardSnapshot;
        error?: string;
      };
      if (!res.ok || !payload.snapshot) {
        showToast("error", payload.error || "Failed to save Ranger changes.");
        return;
      }
      setData(payload.snapshot);
      setEditingRanger(null);
      showToast("success", "Ranger profile and score updated.");
    } catch {
      showToast("error", "Network error while saving changes.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteRanger(id: string) {
    setBusyId(id);
    setStatusMessage(null);

    try {
      const res = await fetch(`/api/admin/rangers/${id}`, {
        method: "DELETE",
      });
      const payload = (await res.json()) as {
        snapshot?: LeaderboardSnapshot;
        error?: string;
      };
      if (!res.ok || !payload.snapshot) {
        showToast("error", payload.error || "Failed to remove Ranger.");
        return;
      }
      setData(payload.snapshot);
      setConfirmDeleteId(null);
      showToast("success", "Ranger removed from leaderboard.");
    } catch {
      showToast("error", "Network error while removing Ranger.");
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
          ? "Cycle reset complete. All Rangers set to 0 points."
          : "Cycle title and description updated."
      );
    } catch {
      showToast("error", "Network error while updating cycle settings.");
    } finally {
      setSavingConfig(false);
    }
  }

  const filteredRangers = data.rangers.filter((r) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      r.name.toLowerCase().includes(q) ||
      r.wing.toLowerCase().includes(q) ||
      r.batch.toLowerCase().includes(q)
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

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* Persistence Warning or Backend Status */}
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
                <strong>Storage / Marketplace</strong> and connect either{" "}
                <strong>Neon Postgres</strong> (sets{" "}
                <code className="font-mono">DATABASE_URL</code>) or{" "}
                <strong>Upstash Redis</strong> (sets{" "}
                <code className="font-mono">UPSTASH_REDIS_REST_URL</code> &amp;{" "}
                <code className="font-mono">UPSTASH_REDIS_REST_TOKEN</code>),
                then redeploy so Admin Portal edits save permanently.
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
              {data.rangers.length} Rangers active - Changes sync immediately to
              /
            </span>
          </div>
        )}

        {/* Toast Feedback */}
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
          {/* Left Column: Add Ranger + Cycle Settings */}
          <div className="space-y-6 lg:col-span-4">
            {/* Add Ranger Card */}
            <section className="rounded-xl border border-zinc-900/10 bg-white p-6 dark:border-white/10 dark:bg-zinc-900/80">
              <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-zinc-950 dark:text-zinc-50">
                Add Ranger
              </h2>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                Add a new Pixels Club member to the Ranger of the Month roster.
              </p>

              <form onSubmit={handleAddRanger} className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="ranger-name"
                    className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                  >
                    Full Name
                  </label>
                  <input
                    id="ranger-name"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Debashis Saha"
                    className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="ranger-wing"
                      className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                    >
                      Club Wing
                    </label>
                    <select
                      id="ranger-wing"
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
                      htmlFor="ranger-batch"
                      className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                    >
                      Batch (Optional)
                    </label>
                    <input
                      id="ranger-batch"
                      value={newBatch}
                      onChange={(e) => setNewBatch(e.target.value)}
                      placeholder="e.g. 2027"
                      className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="ranger-points"
                      className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                    >
                      Starting Points
                    </label>
                    <input
                      id="ranger-points"
                      type="number"
                      min={0}
                      value={newPoints}
                      onChange={(e) => setNewPoints(e.target.value)}
                      className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 font-mono text-sm text-zinc-950 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="ranger-reason"
                      className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                    >
                      Note (Optional)
                    </label>
                    <input
                      id="ranger-reason"
                      value={newReason}
                      onChange={(e) => setNewReason(e.target.value)}
                      placeholder="Initial award"
                      className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={addingRanger}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-amber-500 px-4 text-sm font-semibold text-zinc-950 transition-[transform,background-color] duration-150 ease-out hover:bg-amber-400 active:scale-[0.98] disabled:opacity-50"
                >
                  <Plus size={16} weight="bold" />
                  <span>{addingRanger ? "Adding..." : "Add Ranger"}</span>
                </button>
              </form>
            </section>

            {/* Cycle Config Card */}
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
                    Leaderboard Subtitle
                  </label>
                  <textarea
                    id="cycle-subtitle"
                    rows={3}
                    value={cycleSubtitle}
                    onChange={(e) => setCycleSubtitle(e.target.value)}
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
                      Start New Month (Reset Points to 0)
                    </button>
                  ) : (
                    <div className="space-y-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3">
                      <p className="text-xs font-medium text-red-700 dark:text-red-300">
                        Reset all Rangers&apos; points to 0 for a new month?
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

          {/* Right Column: Manage Points & Roster */}
          <div className="space-y-5 lg:col-span-8">
            <section className="rounded-xl border border-zinc-900/10 bg-white p-6 dark:border-white/10 dark:bg-zinc-900/80">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-zinc-950 dark:text-zinc-50">
                    Manage Points &amp; Roster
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
                    placeholder="Filter Rangers..."
                    aria-label="Filter Rangers"
                    className="h-9 w-full rounded-lg border border-zinc-300 bg-white pl-9 pr-3 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>
              </div>

              {/* Shared Reason Input for Quick Awards */}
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
                  placeholder="e.g. Moksha Event Coverage, Workshop Poster Design"
                  className="h-9 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>

              {/* Roster List */}
              <div className="mt-5 space-y-3">
                {filteredRangers.length === 0 ? (
                  <p className="py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
                    No Rangers match your filter. Add a Ranger using the form.
                  </p>
                ) : (
                  filteredRangers.map((ranger, idx) => {
                    const isBusy = busyId === ranger.id;
                    const customDelta = customDeltaById[ranger.id] ?? "";
                    const isConfirmingDelete = confirmDeleteId === ranger.id;

                    return (
                      <div
                        key={ranger.id}
                        className="rounded-xl border border-zinc-200/90 bg-zinc-50/60 p-4 dark:border-white/10 dark:bg-zinc-950/50"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2.5">
                              <span className="inline-flex h-6 min-w-8 items-center justify-center rounded-md bg-zinc-200 px-1.5 font-mono text-xs font-bold tabular-nums text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                                #{idx + 1}
                              </span>
                              <p className="truncate font-[family-name:var(--font-display)] text-base font-bold text-zinc-950 dark:text-zinc-50">
                                {ranger.name}
                              </p>
                            </div>
                            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                              {ranger.wing}
                              {ranger.batch ? ` - Batch ${ranger.batch}` : ""} -
                              Updated {formatRelativeTime(ranger.updatedAt)}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-3 sm:justify-end">
                            <span className="font-mono text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
                              {ranger.points}{" "}
                              <span className="text-xs font-medium text-zinc-500">
                                pts
                              </span>
                            </span>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(ranger)}
                                aria-label={`Edit ${ranger.name}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 hover:border-amber-500/60 hover:text-zinc-950 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-white"
                              >
                                <PencilSimple size={15} weight="bold" />
                              </button>

                              {!isConfirmingDelete ? (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(ranger.id)}
                                  aria-label={`Remove ${ranger.name}`}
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
                                      void handleDeleteRanger(ranger.id)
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

                        {/* Quick Point Action Row */}
                        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-zinc-200/80 pt-3 dark:border-white/10">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {QUICK_DELTAS.map((delta) => (
                              <button
                                key={delta}
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleAdjustPoints(ranger, delta)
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
                                void handleAdjustPoints(ranger, val);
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
                                  [ranger.id]: e.target.value,
                                }))
                              }
                              placeholder="+/- pts"
                              aria-label={`Custom point delta for ${ranger.name}`}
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

      {/* Edit Ranger Modal */}
      {editingRanger ? (
        <div
          onClick={() => setEditingRanger(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`Edit ${editingRanger.name}`}
            className="w-full max-w-md rounded-xl border border-zinc-900/15 bg-white p-6 shadow-xl dark:border-white/15 dark:bg-zinc-900"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-[family-name:var(--font-display)] text-lg font-bold text-zinc-950 dark:text-zinc-50">
                Edit Ranger
              </h3>
              <button
                type="button"
                onClick={() => setEditingRanger(null)}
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
                  htmlFor="edit-reason"
                  className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                >
                  Update Note (Optional)
                </label>
                <input
                  id="edit-reason"
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  placeholder="Reason if points changed"
                  className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRanger(null)}
                  className="h-10 flex-1 rounded-lg border border-zinc-300 bg-white text-sm font-semibold text-zinc-700 dark:border-white/15 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === editingRanger.id}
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
