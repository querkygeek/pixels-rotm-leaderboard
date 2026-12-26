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
  Crown,
  Lightning,
  MagnifyingGlass,
  Medal,
  Sparkle,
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

  const podiumSlots = useMemo(() => {
    if (topThree.length === 0) return [];
    if (topThree.length === 1) return [topThree[0]];
    if (topThree.length === 2) return [topThree[1], topThree[0]];
    return [topThree[1], topThree[0], topThree[2]];
  }, [topThree]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex-1">
        {/* Passionfroot-inspired Starry Twilight-to-Sunset Hero */}
        <section className="px-3 pt-4 sm:px-6">
          <div className="passion-hero-bg mx-auto max-w-6xl overflow-hidden rounded-3xl px-6 py-12 text-white shadow-[0_20px_50px_rgba(22,19,43,0.18)] sm:px-10 md:py-16">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
                className="lg:col-span-7"
              >
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#FBC59F]">
                  NIT Agartala - Pixels Club
                </p>
                <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl font-semibold tracking-[-0.025em] text-white sm:text-5xl lg:text-6xl">
                  Ranger of the Month
                </h1>
                <p className="mt-4 max-w-[50ch] text-base leading-relaxed text-[#E7E1F2] sm:text-lg">
                  {data.config.subtitle}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <a
                    href="#standings"
                    className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-white px-5 text-sm font-bold text-[#1F1D1A] shadow-sm transition-[transform,background-color] duration-150 ease-out hover:bg-[#FDFBF7] active:scale-[0.97]"
                  >
                    <Trophy size={17} weight="bold" className="text-[#E55B3C]" />
                    <span>Explore Standings</span>
                  </a>
                  <a
                    href="#buira"
                    className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl border border-white/20 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-md transition-[transform,background-color] duration-150 ease-out hover:bg-white/15 active:scale-[0.97]"
                  >
                    <Medal size={17} weight="bold" />
                    <span>Buira of the Month</span>
                  </a>
                </div>
              </motion.div>

              {/* Floating White Spotlight Card (Passionfroot signature) */}
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.5,
                  delay: 0.08,
                  ease: [0.23, 1, 0.32, 1],
                }}
                className="lg:col-span-5"
              >
                {currentLeader ? (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedEntry({ kind: "ranger", item: currentLeader })
                    }
                    className="w-full rounded-2xl border border-[#EAE3D8] bg-white p-6 text-left text-[#1F1D1A] shadow-[0_20px_44px_rgba(18,16,36,0.3)] transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.99] dark:border-white/15 dark:bg-[#1E1B2C] dark:text-[#F8F5EF]"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEBE4] px-3 py-1 font-mono text-xs font-semibold text-[#C94426] dark:bg-[#E55B3C]/20 dark:text-[#F7967D]">
                        <Crown size={14} weight="fill" />
                        <span>Current #1 Ranger</span>
                      </span>
                      <span className="font-mono text-xs font-medium text-[#7C756B] dark:text-[#9890A6]">
                        {data.config.cycleTitle}
                      </span>
                    </div>

                    <div className="mt-5 flex items-center gap-4">
                      <RangerAvatar
                        name={currentLeader.name}
                        avatarUrl={currentLeader.avatarUrl}
                        size="lg"
                        tone="coral"
                      />
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
                          {currentLeader.name}
                        </h2>
                        <p className="mt-0.5 text-sm font-medium text-[#615A52] dark:text-[#B8B0C4]">
                          {currentLeader.wing}
                          {currentLeader.batch
                            ? ` - Batch ${currentLeader.batch}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 flex items-end justify-between border-t border-[#EFE9DF] pt-4 dark:border-white/10">
                      <div>
                        <p className="font-mono text-[11px] text-[#7C756B] dark:text-[#9890A6]">
                          Total Score
                        </p>
                        <p className="mt-0.5 font-mono text-3xl font-bold tabular-nums text-[#E55B3C] dark:text-[#F27A5E]">
                          {currentLeader.points}
                          <span className="ml-1.5 text-xs font-semibold text-[#7C756B] dark:text-[#9890A6]">
                            pts
                          </span>
                        </p>
                      </div>
                      {leaderRecentLog ? (
                        <span className="rounded-lg bg-[#EAF7EF] px-2.5 py-1 font-mono text-xs font-semibold text-[#1D7A46] dark:bg-emerald-500/15 dark:text-emerald-300">
                          {leaderRecentLog.delta >= 0 ? "+" : ""}
                          {leaderRecentLog.delta} pts latest
                        </span>
                      ) : null}
                    </div>
                  </button>
                ) : (
                  <div className="rounded-2xl border border-white/25 bg-white/95 p-7 text-center text-[#1F1D1A] shadow-xl dark:bg-[#1E1B2C]/95 dark:text-[#F8F5EF]">
                    <Sparkle
                      size={28}
                      weight="duotone"
                      className="mx-auto text-[#E55B3C]"
                    />
                    <h2 className="mt-3 font-[family-name:var(--font-display)] text-xl font-semibold">
                      Ready for {data.config.cycleTitle}
                    </h2>
                    <p className="mt-1.5 text-sm text-[#615A52] dark:text-[#B8B0C4]">
                      Add Pixels Club Rangers in the Admin Portal to start the
                      monthly race.
                    </p>
                  </div>
                )}
              </motion.div>
            </div>
          </div>
        </section>

        {/* Warm Cream KPI Strip */}
        <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <MetricTile label="Active Cycle" value={data.config.cycleTitle} />
            <MetricTile
              label="Active Rangers"
              value={String(data.rangers.length)}
              mono
            />
            <MetricTile
              label="Club Points"
              value={`${totalClubPoints} pts`}
              mono
            />
            <MetricTile
              label="Buira Leader"
              value={leadingBuira ? leadingBuira.name.split(" ")[0] : "Open"}
            />
          </div>
        </section>

        {/* Top 3 Podium */}
        {topThree.length > 0 ? (
          <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-3xl">
                  Top Podium
                </h2>
                <p className="mt-1 text-sm text-[#615A52] dark:text-[#B8B0C4]">
                  Leading Pixels Rangers for {data.config.cycleTitle}.
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 items-end gap-4 md:grid-cols-3">
              {podiumSlots.map((ranger) => {
                const isFirst = ranger.rank === 1;
                const gap = leaderPoints - ranger.points;
                const pastelBg =
                  ranger.rank === 1
                    ? "bg-gradient-to-b from-[#FFF1E8] to-white dark:from-[#2C2029] dark:to-[#1E1B2C] border-[#F4C4AD] dark:border-[#E55B3C]/40"
                    : ranger.rank === 2
                      ? "bg-gradient-to-b from-[#F1EFFF] to-white dark:from-[#242138] dark:to-[#1E1B2C] border-[#DEDAF7] dark:border-white/10"
                      : "bg-gradient-to-b from-[#E9F6FF] to-white dark:from-[#1E2938] dark:to-[#1E1B2C] border-[#D3E8F8] dark:border-white/10";
                const tone =
                  ranger.rank === 1
                    ? "coral"
                    : ranger.rank === 2
                      ? "lavender"
                      : "sky";

                return (
                  <motion.button
                    key={ranger.id}
                    type="button"
                    layout={!shouldReduceMotion}
                    transition={SPRING_TRANSITION}
                    onClick={() =>
                      setSelectedEntry({ kind: "ranger", item: ranger })
                    }
                    className={`passion-card-shadow flex w-full flex-col justify-between rounded-2xl border p-6 text-left transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.985] ${pastelBg} ${
                      isFirst
                        ? "order-first md:order-none md:min-h-[246px]"
                        : "md:min-h-[214px]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 font-mono text-xs font-bold ${
                          isFirst
                            ? "bg-[#E55B3C] text-white"
                            : "bg-white/90 text-[#4A453E] ring-1 ring-[#E4DDD2] dark:bg-white/10 dark:text-[#E7E1F2] dark:ring-white/10"
                        }`}
                      >
                        {isFirst ? <Crown size={13} weight="fill" /> : null}
                        <span>Rank #{ranger.rank}</span>
                      </span>
                      <span className="font-mono text-xs text-[#615A52] dark:text-[#9890A6]">
                        {ranger.wing}
                      </span>
                    </div>

                    <div className="mt-5 flex items-center gap-3.5">
                      <RangerAvatar
                        name={ranger.name}
                        avatarUrl={ranger.avatarUrl}
                        size="md"
                        tone={tone}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-[family-name:var(--font-display)] text-lg font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
                          {ranger.name}
                        </p>
                        <p className="text-xs text-[#7C756B] dark:text-[#9890A6]">
                          {ranger.batch
                            ? `Batch ${ranger.batch}`
                            : "Pixels Member"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 flex items-baseline justify-between border-t border-[#EFE9DF] pt-4 dark:border-white/10">
                      <span
                        className={`font-mono text-2xl font-bold tabular-nums ${
                          isFirst
                            ? "text-[#E55B3C] dark:text-[#F27A5E]"
                            : "text-[#1F1D1A] dark:text-[#F8F5EF]"
                        }`}
                      >
                        {ranger.points} pts
                      </span>
                      <span className="font-mono text-xs text-[#7C756B] dark:text-[#9890A6]">
                        {isFirst ? "Leading" : `-${gap} from #1`}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* Full Standings Card Container (Passionfroot Analytics Table style) */}
        <section id="standings" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="passion-card-shadow rounded-3xl border border-[#EAE3D8] bg-white p-5 dark:border-white/10 dark:bg-[#1E1B2C] sm:p-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-3xl">
                  Full Leaderboard
                </h2>
                <p className="mt-1 text-sm text-[#615A52] dark:text-[#B8B0C4]">
                  Click any Ranger to inspect their recent point awards and
                  contributions.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE3D8] bg-[#FAF7F2] px-3 py-1 font-mono text-xs text-[#615A52] dark:border-white/10 dark:bg-[#262238] dark:text-[#B8B0C4]">
                  <span className="h-2 w-2 rounded-full bg-[#249A58]" />
                  <span>Synced {formatRelativeTime(lastSyncedAt)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => void refreshLeaderboard(true)}
                  className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E4DDD2] bg-white px-3.5 font-mono text-xs font-semibold text-[#4A453E] transition-[transform,border-color] duration-150 ease-out hover:border-[#C9BFAF] hover:text-[#1F1D1A] active:scale-[0.97] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4] dark:hover:text-white"
                >
                  <ArrowsClockwise
                    size={13}
                    weight="bold"
                    className={isRefreshing ? "animate-spin" : ""}
                  />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:max-w-sm">
                <MagnifyingGlass
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7C756B] dark:text-[#9890A6]"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Ranger name, wing, or batch..."
                  aria-label="Search Rangers"
                  className="h-10 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] pl-10 pr-4 text-sm text-[#1F1D1A] placeholder:text-[#7C756B] focus:border-[#E55B3C] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#151221] dark:text-[#F8F5EF] dark:placeholder:text-[#9890A6]"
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
                      className={`h-9 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition-[transform,background-color,color] duration-150 ease-out active:scale-[0.97] ${
                        active
                          ? "bg-[#1F1D1A] text-white dark:bg-[#E55B3C]"
                          : "border border-[#E6DFD3] bg-[#FAF7F2] text-[#4A453E] hover:border-[#CFC5B6] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4]"
                      }`}
                    >
                      {wing}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              {filteredRangers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#DFD7CA] bg-[#FAF7F2] p-10 text-center dark:border-white/10 dark:bg-[#151221]">
                  <p className="font-[family-name:var(--font-display)] text-base font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
                    No matching Rangers found
                  </p>
                  <p className="mt-1 text-sm text-[#615A52] dark:text-[#B8B0C4]">
                    Add Rangers from the Admin Portal or adjust your search
                    filter.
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
                      onClick={() =>
                        setSelectedEntry({ kind: "ranger", item: ranger })
                      }
                      className={`flex w-full items-center justify-between gap-4 rounded-2xl border px-4 py-3.5 text-left transition-[transform,border-color,background-color] duration-150 ease-out active:scale-[0.99] sm:px-5 ${
                        isFirst
                          ? "border-[#F4C4AD] bg-[#FFF8F3] dark:border-[#E55B3C]/40 dark:bg-[#271F2C]"
                          : "border-[#EFE9DF] bg-[#FDFBF7] hover:border-[#D9CFC1] hover:bg-white dark:border-white/10 dark:bg-[#171424] dark:hover:border-white/20"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
                        <span
                          className={`inline-flex h-8 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold tabular-nums ${
                            isFirst
                              ? "bg-[#E55B3C] text-white"
                              : ranger.rank <= 3
                                ? "bg-[#EFEAFD] text-[#4B3FA3] dark:bg-[#2D274A] dark:text-[#C9C2FF]"
                                : "bg-[#EFE9DF] text-[#615A52] dark:bg-white/10 dark:text-[#B8B0C4]"
                          }`}
                        >
                          #{ranger.rank}
                        </span>

                        <RangerAvatar
                          name={ranger.name}
                          avatarUrl={ranger.avatarUrl}
                          size="sm"
                          tone={isFirst ? "coral" : "neutral"}
                        />

                        <div className="min-w-0">
                          <p className="truncate text-base font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                            {ranger.name}
                          </p>
                          <p className="truncate text-xs text-[#615A52] dark:text-[#B8B0C4]">
                            {ranger.wing}
                            {ranger.batch ? ` - Batch ${ranger.batch}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-4">
                        <span className="hidden font-mono text-xs text-[#7C756B] dark:text-[#9890A6] sm:inline">
                          {formatRelativeTime(ranger.updatedAt)}
                        </span>
                        <span
                          className={`min-w-[84px] text-right font-mono text-lg font-bold tabular-nums ${
                            isFirst
                              ? "text-[#E55B3C] dark:text-[#F27A5E]"
                              : "text-[#1F1D1A] dark:text-[#F8F5EF]"
                          }`}
                        >
                          {ranger.points}{" "}
                          <span className="text-xs font-medium text-[#7C756B] dark:text-[#9890A6]">
                            pts
                          </span>
                        </span>
                      </div>
                    </motion.button>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* Buira of the Month Section */}
        <section
          id="buira"
          className="border-t border-[#EAE3D8] bg-[#F7F3EC] py-14 dark:border-white/10 dark:bg-[#171423]"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-3xl">
                Buira of the Month
              </h2>
              <p className="mt-1.5 max-w-[58ch] text-sm text-[#615A52] dark:text-[#B8B0C4]">
                {data.config.buiraSubtitle ??
                  "Celebrating the legendary seniors, tireless veterans, and iconic Pixels moments of the month."}
              </p>
            </div>

            {rankedBuiras.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-[#DFD7CA] bg-white p-8 text-center dark:border-white/10 dark:bg-[#1E1B2C]">
                <Medal
                  size={28}
                  weight="duotone"
                  className="mx-auto text-[#E55B3C]"
                />
                <p className="mt-2 font-[family-name:var(--font-display)] text-base font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
                  No Buira nominees added yet
                </p>
                <p className="mt-1 text-sm text-[#615A52] dark:text-[#B8B0C4]">
                  Add Buira of the Month entries and points from the Admin
                  Portal.
                </p>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                {leadingBuira ? (
                  <motion.button
                    type="button"
                    layout={!shouldReduceMotion}
                    transition={SPRING_TRANSITION}
                    onClick={() =>
                      setSelectedEntry({ kind: "buira", item: leadingBuira })
                    }
                    className="passion-card-shadow flex w-full flex-col justify-between rounded-3xl border border-[#E7DFF7] bg-gradient-to-br from-[#F3EEFF] via-white to-[#FFF4EC] p-6 text-left transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.99] dark:border-white/10 dark:from-[#26203B] dark:via-[#1E1B2C] dark:to-[#291F2B] lg:col-span-5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1D1A] px-3 py-1 font-mono text-xs font-bold text-white dark:bg-[#E55B3C]">
                        <Medal size={13} weight="fill" />
                        <span>Buira #1</span>
                      </span>
                      <span className="font-mono text-xs text-[#615A52] dark:text-[#9890A6]">
                        {data.config.cycleTitle}
                      </span>
                    </div>

                    <div className="mt-5 flex items-center gap-4">
                      <RangerAvatar
                        name={leadingBuira.name}
                        size="lg"
                        tone="lavender"
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#1F1D1A] dark:text-[#F8F5EF]">
                          {leadingBuira.name}
                        </h3>
                        <p className="mt-0.5 text-sm font-medium text-[#615A52] dark:text-[#B8B0C4]">
                          {leadingBuira.wing}
                          {leadingBuira.batch
                            ? ` - Batch ${leadingBuira.batch}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 rounded-xl border border-[#EAE3D8] bg-white/85 px-4 py-3 text-sm text-[#4A453E] dark:border-white/10 dark:bg-[#151221]/70 dark:text-[#D4CEC4]">
                      {leadingBuira.note}
                    </div>

                    <div className="mt-5 flex items-baseline justify-between border-t border-[#EAE3D8] pt-4 dark:border-white/10">
                      <span className="font-mono text-xs text-[#7C756B] dark:text-[#9890A6]">
                        Buira Score
                      </span>
                      <span className="font-mono text-2xl font-bold tabular-nums text-[#E55B3C] dark:text-[#F27A5E]">
                        {leadingBuira.points} pts
                      </span>
                    </div>
                  </motion.button>
                ) : null}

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
                        className={`passion-card-shadow flex w-full items-center justify-between gap-4 rounded-2xl border bg-white px-4 py-4 text-left transition-[transform,border-color] duration-150 ease-out hover:border-[#CFC5B6] active:scale-[0.99] dark:bg-[#1E1B2C] sm:px-5 ${
                          isFirst
                            ? "border-[#E0D6F5] dark:border-[#E55B3C]/35"
                            : "border-[#EAE3D8] dark:border-white/10"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span
                            className={`inline-flex h-8 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold tabular-nums ${
                              isFirst
                                ? "bg-[#E55B3C] text-white"
                                : "bg-[#F3EFE8] text-[#4A453E] dark:bg-white/10 dark:text-[#D4CEC4]"
                            }`}
                          >
                            #{buira.rank}
                          </span>
                          <RangerAvatar
                            name={buira.name}
                            size="sm"
                            tone={isFirst ? "lavender" : "neutral"}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-base font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                              {buira.name}
                            </p>
                            <p className="truncate text-xs text-[#615A52] dark:text-[#B8B0C4]">
                              {buira.wing}
                              {buira.batch ? ` - Batch ${buira.batch}` : ""}
                              {buira.note ? ` - ${buira.note}` : ""}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 font-mono text-lg font-bold tabular-nums ${
                            isFirst
                              ? "text-[#E55B3C] dark:text-[#F27A5E]"
                              : "text-[#1F1D1A] dark:text-[#F8F5EF]"
                          }`}
                        >
                          {buira.points}{" "}
                          <span className="text-xs font-medium text-[#7C756B] dark:text-[#9890A6]">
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
        <section id="activity" className="py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-3xl">
                Recent Point Awards
              </h2>
              <p className="mt-1 text-sm text-[#615A52] dark:text-[#B8B0C4]">
                Live updates recorded from the Pixels Admin Portal.
              </p>
            </div>

            {data.logs.length === 0 ? (
              <p className="mt-6 text-sm text-[#7C756B] dark:text-[#9890A6]">
                No point updates logged yet for this cycle.
              </p>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                {data.logs.slice(0, 6).map((log) => (
                  <div
                    key={log.id}
                    className="passion-card-shadow flex flex-col justify-between rounded-2xl border border-[#EAE3D8] bg-white p-5 dark:border-white/10 dark:bg-[#1E1B2C]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                        {log.rangerName}
                      </p>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums ${
                          log.delta > 0
                            ? "bg-[#EAF7EF] text-[#1D7A46] dark:bg-emerald-500/15 dark:text-emerald-300"
                            : "bg-[#F3EFE8] text-[#4A453E] dark:bg-white/10 dark:text-[#D4CEC4]"
                        }`}
                      >
                        <Lightning size={11} weight="fill" />
                        <span>
                          {log.delta > 0 ? `+${log.delta}` : log.delta} pts
                        </span>
                      </span>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#4A453E] dark:text-[#D4CEC4]">
                      {log.reason}
                    </p>
                    <p className="mt-3 font-mono text-[11px] text-[#7C756B] dark:text-[#9890A6]">
                      {formatRelativeTime(log.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Passionfroot-inspired Dusk Atmospheric Footer */}
        <footer className="px-3 pb-3 sm:px-6">
          <div className="passion-footer-bg mx-auto max-w-6xl rounded-3xl px-6 py-9 text-[#E7E1F2] sm:px-10">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">
                  Pixels Club, NIT Agartala
                </p>
                <p className="mt-1 text-xs text-[#C7BED8]">
                  Ranger of the Month &amp; Buira of the Month ({data.config.cycleTitle})
                </p>
              </div>
              <p className="font-mono text-xs text-[#C7BED8]">
                Live rankings synced from the Admin Portal
              </p>
            </div>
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
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#16132B]/65 p-4 backdrop-blur-sm"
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
                className="w-full max-w-lg rounded-3xl border border-[#EAE3D8] bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-[#1E1B2C]"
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
                      tone="coral"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
                          {selectedEntry.item.name}
                        </h3>
                        <span className="rounded-full bg-[#FFEBE4] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#C94426] dark:bg-[#E55B3C]/20 dark:text-[#F7967D]">
                          {selectedEntry.kind === "buira" ? "Buira" : "Ranger"}
                        </span>
                      </div>
                      <p className="text-sm text-[#615A52] dark:text-[#B8B0C4]">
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
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E6DFD3] text-[#615A52] transition-colors hover:bg-[#FAF7F2] dark:border-white/10 dark:text-[#B8B0C4] dark:hover:bg-white/10"
                  >
                    <X size={15} weight="bold" />
                  </button>
                </div>

                {selectedEntry.kind === "buira" && selectedEntry.item.note ? (
                  <p className="mt-4 rounded-xl border border-[#EAE3D8] bg-[#FAF7F2] px-4 py-3 text-sm text-[#4A453E] dark:border-white/10 dark:bg-[#151221] dark:text-[#D4CEC4]">
                    {selectedEntry.item.note}
                  </p>
                ) : null}

                <div className="mt-5 flex items-center justify-between rounded-2xl bg-[#FAF7F2] px-4 py-3.5 dark:bg-[#151221]">
                  <span className="font-mono text-xs text-[#615A52] dark:text-[#9890A6]">
                    Current Score
                  </span>
                  <span className="font-mono text-2xl font-bold tabular-nums text-[#E55B3C] dark:text-[#F27A5E]">
                    {selectedEntry.item.points} pts
                  </span>
                </div>

                <div className="mt-5">
                  <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#7C756B] dark:text-[#9890A6]">
                    Contribution Log
                  </h4>
                  <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
                    {selectedEntryLogs.length === 0 ? (
                      <p className="py-4 text-sm text-[#7C756B] dark:text-[#9890A6]">
                        No individual point logs recorded yet.
                      </p>
                    ) : (
                      selectedEntryLogs.map((log) => (
                        <div
                          key={log.id}
                          className="flex items-start justify-between gap-3 rounded-xl border border-[#EFE9DF] px-3.5 py-2.5 dark:border-white/10"
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
                              {log.reason}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-[#7C756B] dark:text-[#9890A6]">
                              {formatExactDate(log.createdAt)}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-[#1D7A46] dark:text-emerald-300">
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

function MetricTile({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="passion-card-shadow rounded-2xl border border-[#EAE3D8] bg-white px-4 py-3.5 dark:border-white/10 dark:bg-[#1E1B2C]">
      <p className="text-xs font-medium text-[#7C756B] dark:text-[#9890A6]">
        {label}
      </p>
      <p
        className={`mt-1 truncate text-lg font-bold text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-xl ${
          mono ? "font-mono tabular-nums" : "font-[family-name:var(--font-display)]"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function RangerAvatar({
  name,
  avatarUrl,
  size,
  tone = "neutral",
}: {
  name: string;
  avatarUrl?: string;
  size: "sm" | "md" | "lg";
  tone?: "coral" | "lavender" | "sky" | "neutral";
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
        className={`${sizeClass} shrink-0 rounded-full object-cover ring-1 ring-[#E4DDD2] dark:ring-white/15`}
      />
    );
  }

  const toneClass =
    tone === "coral"
      ? "bg-[#FFEBE4] text-[#C94426] ring-1 ring-[#F4C4AD] dark:bg-[#E55B3C]/20 dark:text-[#F7967D] dark:ring-[#E55B3C]/35"
      : tone === "lavender"
        ? "bg-[#ECE9FE] text-[#4B3FA3] ring-1 ring-[#D8D2FA] dark:bg-[#312A56] dark:text-[#C9C2FF] dark:ring-white/15"
        : tone === "sky"
          ? "bg-[#E2F2FE] text-[#1D5E8C] ring-1 ring-[#C5E3FA] dark:bg-[#1E3348] dark:text-[#9FD3F7] dark:ring-white/15"
          : "bg-[#F3EFE8] text-[#4A453E] dark:bg-white/10 dark:text-[#E7E1F2]";

  return (
    <span
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full font-[family-name:var(--font-display)] font-bold ${toneClass}`}
    >
      {getInitials(name)}
    </span>
  );
}
