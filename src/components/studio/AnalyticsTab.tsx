"use client";

import { useMemo, useState } from "react";
import { ChartBar, Fire, Trophy } from "@phosphor-icons/react";
import { getMomentumPoints } from "@/lib/studio-utils";
import type { LeaderboardSnapshot } from "@/lib/types";

interface AnalyticsTabProps {
  snapshot: LeaderboardSnapshot;
  onSelectWing: (wing: string) => void;
  onSelectMember: (kind: "ranger" | "buira", id: string) => void;
}

export function AnalyticsTab({
  snapshot,
  onSelectWing,
  onSelectMember,
}: AnalyticsTabProps) {
  const [combinedFilter, setCombinedFilter] = useState<
    "all" | "ranger" | "buira"
  >("all");

  const wingStats = useMemo(() => {
    const map = new Map<string, { wing: string; points: number; count: number }>();
    for (const r of snapshot.rangers) {
      const curr = map.get(r.wing) ?? { wing: r.wing, points: 0, count: 0 };
      curr.points += r.points;
      curr.count += 1;
      map.set(r.wing, curr);
    }
    return Array.from(map.values()).sort((a, b) => b.points - a.points);
  }, [snapshot.rangers]);

  const maxWingPoints = wingStats[0]?.points || 1;

  // 28-day activity heatmap built from actual logs
  const heatmapDays = useMemo(() => {
    const days: Array<{ key: string; label: string; count: number; pts: number }> =
      [];
    const now = new Date();
    for (let i = 27; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      days.push({
        key,
        label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        count: 0,
        pts: 0,
      });
    }
    const index = new Map(days.map((d, idx) => [d.key, idx]));
    for (const log of snapshot.logs) {
      const key = log.createdAt.slice(0, 10);
      const idx = index.get(key);
      if (idx !== undefined) {
        days[idx].count += 1;
        days[idx].pts += Math.max(0, log.delta);
      }
    }
    return days;
  }, [snapshot.logs]);

  const scoreBuckets = useMemo(() => {
    const buckets = [
      { label: "0-49", count: 0 },
      { label: "50-149", count: 0 },
      { label: "150-299", count: 0 },
      { label: "300+", count: 0 },
    ];
    for (const r of snapshot.rangers) {
      if (r.points < 50) buckets[0].count += 1;
      else if (r.points < 150) buckets[1].count += 1;
      else if (r.points < 300) buckets[2].count += 1;
      else buckets[3].count += 1;
    }
    return buckets;
  }, [snapshot.rangers]);

  const maxBucket = Math.max(1, ...scoreBuckets.map((b) => b.count));

  const topGainer = useMemo(() => {
    let best: { name: string; id: string; gained: number } | null = null;
    for (const r of snapshot.rangers) {
      const gained = getMomentumPoints(r.id, snapshot.logs, 7);
      if (gained > 0 && (!best || gained > best.gained)) {
        best = { name: r.name, id: r.id, gained };
      }
    }
    return best;
  }, [snapshot.rangers, snapshot.logs]);

  const recordLog = useMemo(() => {
    return (
      snapshot.logs
        .filter((l) => l.delta > 0)
        .sort((a, b) => b.delta - a.delta)[0] ?? null
    );
  }, [snapshot.logs]);

  const combinedStandings = useMemo(() => {
    const rangers = snapshot.rangers.map((r) => ({
      id: r.id,
      kind: "ranger" as const,
      name: r.name,
      wing: r.wing,
      points: r.points,
    }));
    const buiras = (snapshot.buiras ?? []).map((b) => ({
      id: b.id,
      kind: "buira" as const,
      name: b.name,
      wing: b.wing,
      points: b.points,
    }));
    const pool =
      combinedFilter === "ranger"
        ? rangers
        : combinedFilter === "buira"
          ? buiras
          : [...rangers, ...buiras];
    return pool.sort((a, b) => b.points - a.points);
  }, [snapshot.rangers, snapshot.buiras, combinedFilter]);

  return (
    <div className="space-y-6">
      {/* Highlights Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#EAE3D8] bg-white p-4 dark:border-white/10 dark:bg-[#151221]">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[#E55B3C]">
            <Fire size={15} weight="fill" />
            <span>7-Day Top Gainer</span>
          </div>
          {topGainer ? (
            <button
              type="button"
              onClick={() => onSelectMember("ranger", topGainer.id)}
              className="mt-2 text-left"
            >
              <p className="font-[family-name:var(--font-display)] text-lg font-bold text-[#1F1D1A] hover:underline dark:text-[#F8F5EF]">
                {topGainer.name}
              </p>
              <p className="font-mono text-xs text-[#1D7A46] dark:text-emerald-300">
                +{topGainer.gained} pts in last 7 days
              </p>
            </button>
          ) : (
            <p className="mt-2 text-sm text-[#615A52] dark:text-[#B8B0C4]">
              No point awards in the last 7 days.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-[#EAE3D8] bg-white p-4 dark:border-white/10 dark:bg-[#151221]">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[#4B3FA3] dark:text-[#C9C2FF]">
            <Trophy size={15} weight="fill" />
            <span>Biggest Single Award</span>
          </div>
          {recordLog ? (
            <div className="mt-2">
              <p className="font-[family-name:var(--font-display)] text-lg font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                {recordLog.rangerName} (+{recordLog.delta} pts)
              </p>
              <p className="truncate text-xs text-[#615A52] dark:text-[#B8B0C4]">
                {recordLog.reason}
              </p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-[#615A52] dark:text-[#B8B0C4]">
              No award records yet.
            </p>
          )}
        </div>
      </div>

      {/* Wing Power Rankings */}
      <div className="rounded-2xl border border-[#EAE3D8] bg-white p-5 dark:border-white/10 dark:bg-[#151221]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ChartBar size={17} weight="bold" className="text-[#E55B3C]" />
            <h4 className="font-[family-name:var(--font-display)] text-base font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
              Wing Power Rankings
            </h4>
          </div>
          <span className="font-mono text-[11px] text-[#7C756B]">
            Click a wing to filter
          </span>
        </div>

        {wingStats.length === 0 ? (
          <p className="mt-3 text-xs text-[#7C756B]">No wing data yet.</p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {wingStats.map((w) => {
              const pct = Math.max(8, Math.round((w.points / maxWingPoints) * 100));
              return (
                <button
                  key={w.wing}
                  type="button"
                  onClick={() => onSelectWing(w.wing)}
                  className="block w-full rounded-xl p-1.5 text-left transition-colors hover:bg-[#FAF7F2] dark:hover:bg-white/5"
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#1F1D1A] dark:text-[#F8F5EF]">
                      {w.wing}{" "}
                      <span className="font-normal text-[#7C756B]">
                        ({w.count} member{w.count > 1 ? "s" : ""})
                      </span>
                    </span>
                    <span className="font-mono tabular-nums text-[#E55B3C]">
                      {w.points} pts
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EFE9DF] dark:bg-white/10">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-[#E55B3C] to-[#F59E6C]"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 28-Day Activity Heatmap & Histogram */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#EAE3D8] bg-white p-5 dark:border-white/10 dark:bg-[#151221]">
          <h4 className="font-[family-name:var(--font-display)] text-base font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
            28-Day Award Heatmap
          </h4>
          <p className="mt-0.5 text-xs text-[#615A52] dark:text-[#B8B0C4]">
            Club activity intensity across the past 4 weeks.
          </p>
          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {heatmapDays.map((d) => {
              const tone =
                d.count === 0
                  ? "bg-[#EFE9DF] dark:bg-white/10"
                  : d.count === 1
                    ? "bg-[#F9C6B4] dark:bg-[#E55B3C]/45"
                    : "bg-[#E55B3C]";
              return (
                <div
                  key={d.key}
                  title={`${d.label}: ${d.count} award(s), +${d.pts} pts`}
                  className={`h-7 rounded-md ${tone}`}
                />
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-[#EAE3D8] bg-white p-5 dark:border-white/10 dark:bg-[#151221]">
          <h4 className="font-[family-name:var(--font-display)] text-base font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
            Score Distribution
          </h4>
          <p className="mt-0.5 text-xs text-[#615A52] dark:text-[#B8B0C4]">
            Rangers grouped by current point tier.
          </p>
          <div className="mt-4 flex h-28 items-end gap-3">
            {scoreBuckets.map((b) => {
              const hPct = Math.max(12, Math.round((b.count / maxBucket) * 100));
              return (
                <div
                  key={b.label}
                  className="flex flex-1 flex-col items-center justify-end gap-1.5"
                >
                  <span className="font-mono text-xs font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                    {b.count}
                  </span>
                  <div
                    style={{ height: `${hPct}%` }}
                    className="w-full rounded-t-lg bg-[#4B3FA3]/85 dark:bg-[#8E82EE]"
                  />
                  <span className="font-mono text-[10px] text-[#7C756B]">
                    {b.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Combined All-Club Index */}
      <div className="rounded-2xl border border-[#EAE3D8] bg-white p-5 dark:border-white/10 dark:bg-[#151221]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-[family-name:var(--font-display)] text-base font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
            Combined Club Index
          </h4>
          <div className="inline-flex rounded-full border border-[#E4DDD2] bg-[#FAF7F2] p-0.5 dark:border-white/10 dark:bg-[#1E1B2C]">
            {(["all", "ranger", "buira"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setCombinedFilter(tab)}
                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                  combinedFilter === tab
                    ? "bg-[#1F1D1A] text-white dark:bg-[#E55B3C]"
                    : "text-[#615A52] dark:text-[#B8B0C4]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 max-h-56 space-y-2 overflow-y-auto pr-1">
          {combinedStandings.map((item, idx) => (
            <button
              key={`${item.kind}-${item.id}`}
              type="button"
              onClick={() => onSelectMember(item.kind, item.id)}
              className="flex w-full items-center justify-between rounded-xl border border-[#EFE9DF] px-3.5 py-2 text-left text-xs hover:bg-[#FAF7F2] dark:border-white/10 dark:hover:bg-white/5"
            >
              <div className="flex items-center gap-2.5">
                <span className="font-mono font-bold text-[#7C756B]">
                  #{idx + 1}
                </span>
                <span className="font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
                  {item.name}
                </span>
                <span className="rounded-full bg-[#F3EFE8] px-2 py-0.5 font-mono text-[10px] uppercase text-[#615A52] dark:bg-white/10 dark:text-[#D4CEC4]">
                  {item.kind}
                </span>
              </div>
              <span className="font-mono font-bold tabular-nums text-[#E55B3C]">
                {item.points} pts
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
