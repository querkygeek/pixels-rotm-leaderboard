"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ClockCounterClockwise,
  FastForward,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  X,
} from "@phosphor-icons/react";
import { formatRelativeTime } from "@/lib/format";
import type { PointLog, Ranger } from "@/lib/types";

interface ReplayFrame {
  stepLabel: string;
  eventText: string;
  timestamp: string;
  deltaText: string;
  standings: Array<{
    id: string;
    name: string;
    wing: string;
    points: number;
    rank: number;
    rankChange: number;
  }>;
}

export function TimeTravelReplayModal({
  open,
  onClose,
  rangers,
  logs,
  cycleTitle,
}: {
  open: boolean;
  onClose: () => void;
  rangers: Ranger[];
  logs: PointLog[];
  cycleTitle: string;
}) {
  const frames = useMemo<ReplayFrame[]>(() => {
    const rangerIds = new Set(rangers.map((r) => r.id));
    const rangerLogs = [...logs]
      .filter((l) => rangerIds.has(l.rangerId))
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );

    // Reconstruct opening baseline before the logged history window
    const scores = new Map<string, number>();
    for (const r of rangers) {
      scores.set(r.id, r.points);
    }
    for (const log of rangerLogs) {
      const cur = scores.get(log.rangerId) ?? 0;
      scores.set(log.rangerId, Math.max(0, cur - log.delta));
    }

    const toStandings = (prevRanks: Map<string, number>) => {
      const list = rangers
        .map((r) => ({
          id: r.id,
          name: r.name,
          wing: r.wing,
          points: scores.get(r.id) ?? 0,
        }))
        .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));

      return list.map((item, idx) => {
        const rank = idx + 1;
        const oldRank = prevRanks.get(item.id) ?? rank;
        return {
          ...item,
          rank,
          rankChange: oldRank - rank,
        };
      });
    };

    const out: ReplayFrame[] = [];
    let prevRanks = new Map<string, number>();
    const startStandings = toStandings(prevRanks);
    startStandings.forEach((s) => prevRanks.set(s.id, s.rank));

    out.push({
      stepLabel: "Cycle Opening",
      eventText: `${cycleTitle} baseline standings before recorded drops`,
      timestamp: rangerLogs[0]?.createdAt ?? new Date().toISOString(),
      deltaText: "START",
      standings: startStandings,
    });

    rangerLogs.forEach((log, idx) => {
      scores.set(
        log.rangerId,
        Math.max(0, (scores.get(log.rangerId) ?? 0) + log.delta)
      );
      const nextStandings = toStandings(prevRanks);
      const nextRanksMap = new Map<string, number>();
      nextStandings.forEach((s) => nextRanksMap.set(s.id, s.rank));
      prevRanks = nextRanksMap;

      out.push({
        stepLabel: `Award #${idx + 1}`,
        eventText: `${log.rangerName}: ${log.reason}`,
        timestamp: log.createdAt,
        deltaText: log.delta >= 0 ? `+${log.delta} pts` : `${log.delta} pts`,
        standings: nextStandings,
      });
    });

    return out;
  }, [rangers, logs, cycleTitle]);

  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [fast, setFast] = useState(false);

  useEffect(() => {
    if (!open || !playing || frames.length <= 1) return;
    const ms = fast ? 550 : 1050;
    const timer = setInterval(() => {
      setFrameIdx((cur) => {
        if (cur >= frames.length - 1) {
          setPlaying(false);
          return cur;
        }
        return cur + 1;
      });
    }, ms);
    return () => clearInterval(timer);
  }, [open, playing, fast, frames.length]);

  if (!open) return null;

  const safeIdx = Math.min(frameIdx, Math.max(0, frames.length - 1));
  const frame = frames[safeIdx];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#16132B]/75 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Time-Travel Leaderboard Replay"
        className="w-full max-w-2xl overflow-hidden rounded-3xl border border-[#EAE3D8] bg-[#FDFBF7] shadow-2xl dark:border-white/15 dark:bg-[#1A1727]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#EAE3D8] bg-white px-4 py-3.5 dark:border-white/10 dark:bg-[#151221] sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFEBE4] text-[#E55B3C] dark:bg-[#E55B3C]/20">
              <ClockCounterClockwise size={18} weight="bold" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate font-[family-name:var(--font-display)] text-base font-bold text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-lg">
                Rewind the Month Replay
              </h3>
              <p className="truncate font-mono text-[11px] text-[#7C756B] dark:text-[#9890A6]">
                Frame {safeIdx + 1} of {frames.length} · {frame?.stepLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Replay"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E4DDD2] bg-[#FAF7F2] text-[#615A52] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4]"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {frame ? (
            <>
              {/* Active Timeline Event Pill */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EAE3D8] bg-white px-4 py-3 dark:border-white/10 dark:bg-[#151221]">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                    {frame.eventText}
                  </p>
                  <p className="font-mono text-[11px] text-[#7C756B] dark:text-[#9890A6]">
                    {formatRelativeTime(frame.timestamp)}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[#EAF7EF] px-2.5 py-1 font-mono text-xs font-bold text-[#1D7A46] dark:bg-emerald-500/15 dark:text-emerald-300">
                  {frame.deltaText}
                </span>
              </div>

              {/* Scrubber Slider & Transport Controls */}
              <div className="rounded-2xl border border-[#EAE3D8] bg-white p-4 dark:border-white/10 dark:bg-[#151221]">
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, frames.length - 1)}
                  value={safeIdx}
                  onChange={(e) => {
                    setPlaying(false);
                    setFrameIdx(Number(e.target.value));
                  }}
                  aria-label="Replay timeline scrubber"
                  className="w-full accent-[#E55B3C]"
                />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPlaying(false);
                        setFrameIdx(0);
                      }}
                      className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full border border-[#E4DDD2] px-3 font-mono text-xs font-semibold text-[#4A453E] dark:border-white/15 dark:text-[#D4CEC4]"
                    >
                      <SkipBack size={13} weight="bold" />
                      <span>Start</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (safeIdx >= frames.length - 1) setFrameIdx(0);
                        setPlaying((p) => !p);
                      }}
                      disabled={frames.length <= 1}
                      className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#E55B3C] px-4 font-mono text-xs font-bold text-white disabled:opacity-50"
                    >
                      {playing ? <Pause size={13} weight="fill" /> : <Play size={13} weight="fill" />}
                      <span>{playing ? "Pause" : "Play Replay"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPlaying(false);
                        setFrameIdx(frames.length - 1);
                      }}
                      className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full border border-[#E4DDD2] px-3 font-mono text-xs font-semibold text-[#4A453E] dark:border-white/15 dark:text-[#D4CEC4]"
                    >
                      <SkipForward size={13} weight="bold" />
                      <span>Live</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setFast((f) => !f)}
                    className={`inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full px-3 font-mono text-xs font-bold ${
                      fast
                        ? "bg-[#1F1D1A] text-white dark:bg-[#4B3FA3]"
                        : "border border-[#E4DDD2] text-[#615A52] dark:border-white/15 dark:text-[#B8B0C4]"
                    }`}
                  >
                    <FastForward size={13} weight="bold" />
                    <span>{fast ? "2x Speed" : "1x Speed"}</span>
                  </button>
                </div>
              </div>

              {/* Animated Snapshot Rows */}
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {frame.standings.map((row) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#EAE3D8] bg-white px-4 py-2.5 dark:border-white/10 dark:bg-[#1E1B2C]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`inline-flex h-7 w-9 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                          row.rank === 1
                            ? "bg-[#E55B3C] text-white"
                            : "bg-[#F3EFE8] text-[#4A453E] dark:bg-white/10 dark:text-[#D4CEC4]"
                        }`}
                      >
                        #{row.rank}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                          {row.name}
                        </p>
                        <p className="text-[11px] text-[#7C756B] dark:text-[#9890A6]">
                          {row.wing}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {row.rankChange !== 0 ? (
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                            row.rankChange > 0
                              ? "bg-[#EAF7EF] text-[#1D7A46] dark:bg-emerald-500/15 dark:text-emerald-300"
                              : "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                          }`}
                        >
                          {row.rankChange > 0
                            ? `UP +${row.rankChange}`
                            : `DOWN ${row.rankChange}`}
                        </span>
                      ) : null}
                      <span className="font-mono text-base font-bold tabular-nums text-[#1F1D1A] dark:text-[#F8F5EF]">
                        {row.points} pts
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
