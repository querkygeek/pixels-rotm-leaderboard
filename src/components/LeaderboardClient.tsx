"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  ArrowsClockwise,
  ClockCounterClockwise,
  Crown,
  Lightning,
  MagnifyingGlass,
  Medal,
  Trophy,
  X,
} from "@phosphor-icons/react";
import { formatExactDate, formatRelativeTime, getInitials } from "@/lib/format";
import type { BuiraEntry, LeaderboardSnapshot, Ranger } from "@/lib/types";

interface LeaderboardClientProps {
  initialData: LeaderboardSnapshot;
}

const SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 320,
  damping: 30,
};

export function LeaderboardClient({ initialData }: LeaderboardClientProps) {
  const [data, setData] = useState<LeaderboardSnapshot>(initialData);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedWing, setSelectedWing] = useState<string>("All");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>(
    initialData.config.updatedAt
  );
  const [selectedEntry, setSelectedEntry] = useState<
    | { kind: "ranger"; item: Ranger }
    | { kind: "buira"; item: BuiraEntry }
    | null
  >(null);
  const shouldReduceMotion = useReducedMotion();

  const refreshLeaderboard = useCallback(async (manual = false) => {
    if (manual) setIsRefreshing(true);
    try {
      const res = await fetch("/api/leaderboard", { cache: "no-store" });
      if (!res.ok) return;
      const fresh = (await res.json()) as LeaderboardSnapshot;
      setData(fresh);
      setLastSyncedAt(new Date().toISOString());
    } catch {
      // keep existing snapshot on transient network hiccup
    } finally {
      if (manual) {
        setTimeout(() => setIsRefreshing(false), 300);
      }
    }
  }, []);

  useEffect(() => {
    const intervalId = setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshLeaderboard(false);
      }
    }, 15000);

    const handleFocus = () => {
      void refreshLeaderboard(false);
    };

    window.addEventListener("focus", handleFocus);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
    };
  }, [refreshLeaderboard]);

  useEffect(() => {
    if (!selectedEntry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedEntry(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedEntry]);

  const wings = useMemo(() => {
    const set = new Set<string>(data.rangers.map((r) => r.wing));
    return ["All", ...Array.from(set)];
  }, [data.rangers]);

  const rankedRangers = useMemo(() => {
    return data.rangers.map((ranger, index) => ({
      ...ranger,
      rank: index + 1,
    }));
  }, [data.rangers]);

  const filteredRangers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rankedRangers.filter((r) => {
      const matchesWing = selectedWing === "All" || r.wing === selectedWing;
      const matchesQuery =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.wing.toLowerCase().includes(q) ||
        r.batch.toLowerCase().includes(q);
      return matchesWing && matchesQuery;
    });
  }, [rankedRangers, searchQuery, selectedWing]);

  const topThree = rankedRangers.slice(0, 3);
  const currentLeader = rankedRangers[0] ?? null;
  const leaderPoints = currentLeader?.points ?? 0;

  const leaderRecentLog = useMemo(() => {
    if (!currentLeader) return null;
    return data.logs.find((l) => l.rangerId === currentLeader.id) ?? null;
  }, [currentLeader, data.logs]);

  const selectedEntryLogs = useMemo(() => {
    if (!selectedEntry) return [];
    return data.logs.filter((l) => l.rangerId === selectedEntry.item.id);
  }, [selectedEntry, data.logs]);

  const rankedBuiras = useMemo(() => {
    return (data.buiras ?? []).map((b, idx) => ({
      ...b,
      rank: idx + 1,
    }));
  }, [data.buiras]);

  const leadingBuira = rankedBuiras[0] ?? null;

  const totalClubPoints = useMemo(
    () => data.rangers.reduce((sum, r) => sum + r.points, 0),
    [data.rangers]
  );

  // Desktop podium order: #2 left, #1 center (elevated), #3 right
  const podiumSlots = useMemo(() => {
    if (topThree.length === 0) return [];
    if (topThree.length === 1) return [topThree[0]];
    if (topThree.length === 2) return [topThree[1], topThree[0]];
    return [topThree[1], topThree[0], topThree[2]];
  }, [topThree]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex-1">
        {/* Hero Section: Asymmetric Split */}
        <section className="studio-grid-bg border-b border-zinc-900/10 dark:border-white/10">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8">
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
              className="lg:col-span-7"
            >
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-400">
                NIT Agartala - Ranger of the Month
              </p>
              <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-5xl lg:text-6xl">
                Pixels Club Standings
              </h1>
              <p className="mt-4 max-w-[54ch] text-base leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-lg">
                {data.config.subtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href="#standings"
                  className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-lg bg-amber-500 px-5 text-sm font-semibold text-zinc-950 transition-[transform,background-color] duration-150 ease-out hover:bg-amber-400 active:scale-[0.97]"
                >
                  <Trophy size={18} weight="bold" />
                  <span>Explore Standings</span>
                </a>
                <a
                  href="#activity"
                  className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-lg border border-zinc-300 bg-white px-5 text-sm font-semibold text-zinc-900 transition-[transform,border-color,background-color] duration-150 ease-out hover:border-zinc-400 hover:bg-zinc-50 active:scale-[0.97] dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-white/25 dark:hover:bg-zinc-800"
                >
                  <ClockCounterClockwise size={18} weight="bold" />
                  <span>Recent Activity</span>
                </a>
              </div>
            </motion.div>

            {/* Right Column: Live #1 Ranger Spotlight */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.5,
                delay: 0.08,
                ease: [0.23, 1, 0.32, 1],
              }}
              className="lg:col-span-5"
            >
              {currentLeader ? (
                <div className="relative overflow-hidden rounded-xl border border-amber-500/35 bg-white p-6 shadow-sm dark:bg-zinc-900/90">
                  <div className="flex items-start justify-between gap-4">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 px-3 py-1 font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
                      <Crown size={15} weight="fill" />
                      <span>Current Leader</span>
                    </span>
                    <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                      {data.config.cycleTitle}
                    </span>
                  </div>

                  <div className="mt-6 flex items-center gap-4">
                    <RangerAvatar
                      name={currentLeader.name}
                      avatarUrl={currentLeader.avatarUrl}
                      size="lg"
                      highlight
                    />
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                        {currentLeader.name}
                      </h2>
                      <p className="mt-0.5 text-sm font-medium text-zinc-600 dark:text-zinc-400">
                        {currentLeader.wing}
                        {currentLeader.batch
                          ? ` - Batch ${currentLeader.batch}`
                          : ""}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-4 border-t border-zinc-200 pt-5 dark:border-white/10">
                    <div>
                      <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                        Total Score
                      </p>
                      <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
                        {currentLeader.points}
                        <span className="ml-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                          pts
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                        Active Rangers
                      </p>
                      <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
                        {data.rangers.length}
                      </p>
                    </div>
                  </div>

                  {leaderRecentLog ? (
                    <div className="mt-5 rounded-lg border border-zinc-200/80 bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-700 dark:border-white/10 dark:bg-zinc-950/60 dark:text-zinc-300">
                      <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                        {leaderRecentLog.delta >= 0 ? "+" : ""}
                        {leaderRecentLog.delta} pts
                      </span>{" "}
                      <span>{leaderRecentLog.reason}</span>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center dark:border-white/15 dark:bg-zinc-900/60">
                  <Trophy
                    size={32}
                    className="mx-auto text-amber-500"
                    weight="duotone"
                  />
                  <h2 className="mt-3 font-[family-name:var(--font-display)] text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                    No Rangers Added Yet
                  </h2>
                  <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
                    Open the Admin Portal to add club members and award their
                    first points.
                  </p>
                </div>
              )}
            </motion.div>
          </div>
        </section>

        {/* Top 3 Podium */}
        {topThree.length > 0 ? (
          <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-3xl">
                  Top Podium
                </h2>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  Highest-scoring Pixels Rangers for {data.config.cycleTitle}.
                </p>
              </div>
              <div className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                Combined club score:{" "}
                <span className="font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                  {totalClubPoints} pts
                </span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 items-end gap-4 md:grid-cols-3">
              {podiumSlots.map((ranger) => {
                const isFirst = ranger.rank === 1;
                const gap = leaderPoints - ranger.points;
                return (
                  <motion.button
                    key={ranger.id}
                    type="button"
                    layout={!shouldReduceMotion}
                    transition={SPRING_TRANSITION}
                    onClick={() => setSelectedEntry({ kind: "ranger", item: ranger })}
                    className={`group flex w-full flex-col justify-between rounded-xl border p-6 text-left transition-[transform,border-color,background-color] duration-150 ease-out active:scale-[0.985] ${
                      isFirst
                        ? "order-first border-amber-500/45 bg-white shadow-sm dark:bg-zinc-900 md:order-none md:min-h-[244px]"
                        : "border-zinc-900/10 bg-white/85 hover:border-zinc-900/20 dark:border-white/10 dark:bg-zinc-900/65 dark:hover:border-white/20 md:min-h-[212px]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 font-mono text-xs font-bold ${
                          isFirst
                            ? "bg-amber-500 text-zinc-950"
                            : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                        }`}
                      >
                        {isFirst ? <Crown size={14} weight="fill" /> : null}
                        <span>Rank #{ranger.rank}</span>
                      </span>
                      <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                        {ranger.wing}
                      </span>
                    </div>

                    <div className="mt-5 flex items-center gap-3.5">
                      <RangerAvatar
                        name={ranger.name}
                        avatarUrl={ranger.avatarUrl}
                        size="md"
                        highlight={isFirst}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-[family-name:var(--font-display)] text-lg font-bold text-zinc-950 dark:text-zinc-50">
                          {ranger.name}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {ranger.batch
                            ? `Batch ${ranger.batch}`
                            : "Pixels Member"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 flex items-baseline justify-between border-t border-zinc-200/80 pt-4 dark:border-white/10">
                      <span
                        className={`font-mono text-2xl font-bold tabular-nums ${
                          isFirst
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-zinc-950 dark:text-zinc-100"
                        }`}
                      >
                        {ranger.points} pts
                      </span>
                      <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                        {isFirst ? "Leading" : `-${gap} from #1`}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* Full Standings Section */}
        <section
          id="standings"
          className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-3xl">
                Full Leaderboard
              </h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Click any Ranger to inspect their recent point awards and
                contributions.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 font-mono text-xs text-zinc-600 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-400">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                <span>Synced {formatRelativeTime(lastSyncedAt)}</span>
              </span>
              <button
                type="button"
                onClick={() => void refreshLeaderboard(true)}
                className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-300 bg-white px-3 font-mono text-xs font-medium text-zinc-700 transition-[transform,border-color] duration-150 ease-out hover:border-amber-500/50 hover:text-zinc-950 active:scale-[0.97] dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-white"
              >
                <ArrowsClockwise
                  size={14}
                  weight="bold"
                  className={isRefreshing ? "animate-spin" : ""}
                />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* Search and Wing Filters */}
          <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <MagnifyingGlass
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-zinc-400"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Ranger name, wing, or batch..."
                aria-label="Search Rangers"
                className="h-10 w-full rounded-lg border border-zinc-300 bg-white pl-10 pr-4 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {wings.map((wing) => {
                const active = selectedWing === wing;
                return (
                  <button
                    key={wing}
                    type="button"
                    onClick={() => setSelectedWing(wing)}
                    className={`h-9 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-[transform,background-color,color,border-color] duration-150 ease-out active:scale-[0.97] ${
                      active
                        ? "bg-amber-500 text-zinc-950"
                        : "border border-zinc-300/80 bg-white text-zinc-700 hover:border-zinc-400 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-white/20"
                    }`}
                  >
                    {wing}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Standings Rows */}
          <div className="mt-5 space-y-2.5">
            {filteredRangers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center dark:border-white/10 dark:bg-zinc-900/60">
                <p className="font-[family-name:var(--font-display)] text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  No matching Rangers found
                </p>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  Try clearing your search filter or selecting a different wing.
                </p>
              </div>
            ) : (
              filteredRangers.map((ranger) => {
                const isFirst = ranger.rank === 1;
                return (
                  <motion.button
                    key={ranger.id}
                    type="button"
                    layout={!shouldReduceMotion}
                    transition={SPRING_TRANSITION}
                    onClick={() => setSelectedEntry({ kind: "ranger", item: ranger })}
                    className={`flex w-full items-center justify-between gap-4 rounded-xl border px-4 py-3.5 text-left transition-[transform,border-color,background-color] duration-150 ease-out active:scale-[0.99] sm:px-5 ${
                      isFirst
                        ? "border-amber-500/40 bg-white dark:bg-zinc-900"
                        : "border-zinc-900/10 bg-white/90 hover:border-amber-500/40 dark:border-white/10 dark:bg-zinc-900/70 dark:hover:border-amber-500/40"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
                      <span
                        className={`inline-flex h-8 w-10 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold tabular-nums ${
                          isFirst
                            ? "bg-amber-500 text-zinc-950"
                            : ranger.rank <= 3
                              ? "bg-zinc-900 text-zinc-50 dark:bg-zinc-800 dark:text-amber-300"
                              : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800/80 dark:text-zinc-400"
                        }`}
                      >
                        #{ranger.rank}
                      </span>

                      <RangerAvatar
                        name={ranger.name}
                        avatarUrl={ranger.avatarUrl}
                        size="sm"
                        highlight={isFirst}
                      />

                      <div className="min-w-0">
                        <p className="truncate font-[family-name:var(--font-display)] text-base font-semibold text-zinc-950 dark:text-zinc-50">
                          {ranger.name}
                        </p>
                        <p className="truncate text-xs text-zinc-600 dark:text-zinc-400">
                          {ranger.wing}
                          {ranger.batch ? ` - Batch ${ranger.batch}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-4">
                      <span className="hidden font-mono text-xs text-zinc-500 dark:text-zinc-400 sm:inline">
                        Updated {formatRelativeTime(ranger.updatedAt)}
                      </span>
                      <span
                        className={`min-w-[84px] text-right font-mono text-lg font-bold tabular-nums ${
                          isFirst
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-zinc-950 dark:text-zinc-100"
                        }`}
                      >
                        {ranger.points}{" "}
                        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                          pts
                        </span>
                      </span>
                    </div>
                  </motion.button>
                );
              })
            )}
          </div>
        </section>

        {/* Buira of the Month Section */}
        <section
          id="buira"
          className="border-t border-zinc-900/10 py-12 dark:border-white/10"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-3xl">
                Buira of the Month
              </h2>
              <p className="mt-1 max-w-[60ch] text-sm text-zinc-600 dark:text-zinc-400">
                {data.config.buiraSubtitle ??
                  "Celebrating the legendary seniors, tireless veterans, and iconic Pixels moments of the month."}
              </p>
            </div>

            {rankedBuiras.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center dark:border-white/15 dark:bg-zinc-900/60">
                <Medal
                  size={28}
                  weight="duotone"
                  className="mx-auto text-amber-500"
                />
                <p className="mt-2 font-[family-name:var(--font-display)] text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  No Buira nominees added yet
                </p>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  Add Buira of the Month entries and points from the Admin
                  Portal.
                </p>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                {/* Leading Buira Spotlight */}
                {leadingBuira ? (
                  <motion.button
                    type="button"
                    layout={!shouldReduceMotion}
                    transition={SPRING_TRANSITION}
                    onClick={() =>
                      setSelectedEntry({ kind: "buira", item: leadingBuira })
                    }
                    className="flex w-full flex-col justify-between rounded-xl border border-amber-500/40 bg-white p-6 text-left shadow-sm transition-[transform,border-color] duration-150 ease-out hover:border-amber-500/60 active:scale-[0.99] dark:bg-zinc-900 lg:col-span-5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1 font-mono text-xs font-bold text-zinc-950">
                        <Medal size={14} weight="fill" />
                        <span>Buira #1</span>
                      </span>
                      <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                        {data.config.cycleTitle}
                      </span>
                    </div>

                    <div className="mt-5 flex items-center gap-4">
                      <RangerAvatar
                        name={leadingBuira.name}
                        size="lg"
                        highlight
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                          {leadingBuira.name}
                        </h3>
                        <p className="mt-0.5 text-sm font-medium text-zinc-600 dark:text-zinc-400">
                          {leadingBuira.wing}
                          {leadingBuira.batch
                            ? ` - Batch ${leadingBuira.batch}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 rounded-lg border border-zinc-200/80 bg-zinc-50 px-3.5 py-3 text-sm text-zinc-700 dark:border-white/10 dark:bg-zinc-950/60 dark:text-zinc-300">
                      {leadingBuira.note}
                    </div>

                    <div className="mt-5 flex items-baseline justify-between border-t border-zinc-200/80 pt-4 dark:border-white/10">
                      <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                        Buira Score
                      </span>
                      <span className="font-mono text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
                        {leadingBuira.points} pts
                      </span>
                    </div>
                  </motion.button>
                ) : null}

                {/* Buira Contenders List */}
                <div className="space-y-2.5 lg:col-span-7">
                  {rankedBuiras.map((buira) => {
                    const isFirst = buira.rank === 1;
                    return (
                      <motion.button
                        key={buira.id}
                        type="button"
                        layout={!shouldReduceMotion}
                        transition={SPRING_TRANSITION}
                        onClick={() =>
                          setSelectedEntry({ kind: "buira", item: buira })
                        }
                        className={`flex w-full items-center justify-between gap-4 rounded-xl border px-4 py-3.5 text-left transition-[transform,border-color,background-color] duration-150 ease-out active:scale-[0.99] sm:px-5 ${
                          isFirst
                            ? "border-amber-500/35 bg-white dark:bg-zinc-900"
                            : "border-zinc-900/10 bg-white/90 hover:border-amber-500/40 dark:border-white/10 dark:bg-zinc-900/70 dark:hover:border-amber-500/40"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span
                            className={`inline-flex h-8 w-10 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold tabular-nums ${
                              isFirst
                                ? "bg-amber-500 text-zinc-950"
                                : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                            }`}
                          >
                            #{buira.rank}
                          </span>
                          <RangerAvatar
                            name={buira.name}
                            size="sm"
                            highlight={isFirst}
                          />
                          <div className="min-w-0">
                            <p className="truncate font-[family-name:var(--font-display)] text-base font-semibold text-zinc-950 dark:text-zinc-50">
                              {buira.name}
                            </p>
                            <p className="truncate text-xs text-zinc-600 dark:text-zinc-400">
                              {buira.wing}
                              {buira.batch ? ` - Batch ${buira.batch}` : ""}
                              {buira.note ? ` - ${buira.note}` : ""}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 font-mono text-lg font-bold tabular-nums ${
                            isFirst
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-zinc-950 dark:text-zinc-100"
                          }`}
                        >
                          {buira.points}{" "}
                          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                            pts
                          </span>
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Recent Point Activity Feed */}
        <section
          id="activity"
          className="border-t border-zinc-900/10 bg-stone-200/40 py-12 dark:border-white/10 dark:bg-zinc-950/60"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                  Recent Point Awards
                </h2>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  Transparent log of recent points recorded from the Admin
                  Portal.
                </p>
              </div>
            </div>

            {data.logs.length === 0 ? (
              <p className="mt-6 text-sm text-zinc-500 dark:text-zinc-400">
                No point updates logged yet for this cycle.
              </p>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {data.logs.slice(0, 6).map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-col justify-between rounded-xl border border-zinc-900/10 bg-white p-4 dark:border-white/10 dark:bg-zinc-900/75"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-[family-name:var(--font-display)] text-sm font-bold text-zinc-950 dark:text-zinc-50">
                        {log.rangerName}
                      </p>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 font-mono text-xs font-bold tabular-nums ${
                          log.delta > 0
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                            : "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                        }`}
                      >
                        <Lightning size={12} weight="fill" />
                        <span>
                          {log.delta > 0 ? `+${log.delta}` : log.delta} pts
                        </span>
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
                      {log.reason}
                    </p>
                    <p className="mt-3 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                      {formatRelativeTime(log.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-zinc-900/10 py-8 dark:border-white/10">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 text-xs text-zinc-500 dark:text-zinc-400 sm:flex-row sm:items-center sm:px-6 lg:px-8">
            <p>
              Pixels Club, NIT Agartala - Ranger of the Month Leaderboard (
              {data.config.cycleTitle})
            </p>
            <p className="font-mono">
              Live rankings synced automatically from the Admin Portal
            </p>
          </div>
        </footer>

        {/* Entry History Modal */}
        <AnimatePresence>
          {selectedEntry ? (
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setSelectedEntry(null)}
              className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 p-4 backdrop-blur-sm"
            >
              <motion.div
                initial={
                  shouldReduceMotion ? false : { opacity: 0, scale: 0.96, y: 8 }
                }
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-label={`${selectedEntry.item.name} point history`}
                className="w-full max-w-lg rounded-xl border border-zinc-900/15 bg-white p-6 shadow-xl dark:border-white/15 dark:bg-zinc-900"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <RangerAvatar
                      name={selectedEntry.item.name}
                      avatarUrl={
                        selectedEntry.kind === "ranger"
                          ? selectedEntry.item.avatarUrl
                          : undefined
                      }
                      size="md"
                      highlight
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-[family-name:var(--font-display)] text-xl font-bold text-zinc-950 dark:text-zinc-50">
                          {selectedEntry.item.name}
                        </h3>
                        <span className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                          {selectedEntry.kind === "buira" ? "Buira" : "Ranger"}
                        </span>
                      </div>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        {selectedEntry.item.wing}
                        {selectedEntry.item.batch
                          ? ` - Batch ${selectedEntry.item.batch}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedEntry(null)}
                    aria-label="Close modal"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-white/10 dark:text-zinc-400 dark:hover:bg-zinc-800"
                  >
                    <X size={16} weight="bold" />
                  </button>
                </div>

                {selectedEntry.kind === "buira" && selectedEntry.item.note ? (
                  <p className="mt-4 rounded-lg border border-zinc-200/80 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-700 dark:border-white/10 dark:bg-zinc-950/60 dark:text-zinc-300">
                    {selectedEntry.item.note}
                  </p>
                ) : null}

                <div className="mt-5 flex items-center justify-between rounded-lg bg-zinc-100 px-4 py-3 dark:bg-zinc-950/70">
                  <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    Current Score
                  </span>
                  <span className="font-mono text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
                    {selectedEntry.item.points} pts
                  </span>
                </div>

                <div className="mt-5">
                  <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Contribution Log
                  </h4>
                  <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
                    {selectedEntryLogs.length === 0 ? (
                      <p className="py-4 text-sm text-zinc-500 dark:text-zinc-400">
                        No individual point logs recorded yet.
                      </p>
                    ) : (
                      selectedEntryLogs.map((log) => (
                        <div
                          key={log.id}
                          className="flex items-start justify-between gap-3 rounded-lg border border-zinc-200/80 px-3.5 py-2.5 dark:border-white/10"
                        >
                          <div>
                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                              {log.reason}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                              {formatExactDate(log.createdAt)}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-amber-600 dark:text-amber-400">
                            {log.delta > 0 ? `+${log.delta}` : log.delta} pts
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

function RangerAvatar({
  name,
  avatarUrl,
  size,
  highlight = false,
}: {
  name: string;
  avatarUrl?: string;
  size: "sm" | "md" | "lg";
  highlight?: boolean;
}) {
  const sizeClass =
    size === "lg"
      ? "h-14 w-14 text-lg"
      : size === "md"
        ? "h-11 w-11 text-sm"
        : "h-9 w-9 text-xs";

  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={name}
        className={`${sizeClass} shrink-0 rounded-lg object-cover ring-1 ${
          highlight ? "ring-amber-500/60" : "ring-zinc-300 dark:ring-white/15"
        }`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-lg font-[family-name:var(--font-display)] font-bold ${
        highlight
          ? "bg-amber-500/20 text-amber-700 ring-1 ring-amber-500/40 dark:text-amber-300"
          : "bg-zinc-200/80 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200"
      }`}
    >
      {getInitials(name)}
    </span>
  );
}
