"use client";

import { useMemo, useState } from "react";
import { ArrowsLeftRight, Crown, Shuffle, X } from "@phosphor-icons/react";
import { computeEntryBadges } from "@/lib/badges";
import { getInitials } from "@/lib/format";
import type { PointLog, Ranger } from "@/lib/types";

interface VersusComparePanelProps {
  rangers: Array<Ranger & { rank: number }>;
  logs: PointLog[];
  onClose: () => void;
}

export function VersusComparePanel({
  rangers,
  logs,
  onClose,
}: VersusComparePanelProps) {
  const [leftId, setLeftId] = useState<string>(rangers[0]?.id ?? "");
  const [rightId, setRightId] = useState<string>(
    rangers[1]?.id ?? rangers[0]?.id ?? ""
  );

  const left = useMemo(
    () => rangers.find((r) => r.id === leftId) ?? rangers[0],
    [rangers, leftId]
  );
  const right = useMemo(
    () => rangers.find((r) => r.id === rightId) ?? rangers[1] ?? rangers[0],
    [rangers, rightId]
  );

  if (!left || !right) return null;

  const leftLogs = logs.filter((l) => l.rangerId === left.id);
  const rightLogs = logs.filter((l) => l.rangerId === right.id);
  const diff = Math.abs(left.points - right.points);
  const leader =
    left.points === right.points
      ? null
      : left.points > right.points
        ? left
        : right;
  const tasksToCatchUp = diff === 0 ? 0 : Math.ceil((diff + 1) / 25);
  const totalCombined = Math.max(1, left.points + right.points);
  const leftPct = Math.round((left.points / totalCombined) * 100);
  const sameWing = left.wing === right.wing;
  const leftBadges = computeEntryBadges({
    id: left.id,
    rank: left.rank,
    points: left.points,
    updatedAt: left.updatedAt,
    logs,
  });
  const rightBadges = computeEntryBadges({
    id: right.id,
    rank: right.rank,
    points: right.points,
    updatedAt: right.updatedAt,
    logs,
  });

  function handleSwap() {
    setLeftId(right.id);
    setRightId(left.id);
  }

  function handleRandomDuel() {
    if (rangers.length < 2) return;
    const i = Math.floor(Math.random() * rangers.length);
    let j = Math.floor(Math.random() * rangers.length);
    if (j === i) j = (i + 1) % rangers.length;
    setLeftId(rangers[i].id);
    setRightId(rangers[j].id);
  }

  return (
    <div className="mt-6 rounded-2xl border border-[#F4C4AD] bg-gradient-to-br from-[#FFF5EE] via-white to-[#F3EEFF] p-5 dark:border-[#E55B3C]/35 dark:from-[#261E2B] dark:via-[#1E1B2C] dark:to-[#232038]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#E55B3C] text-white">
            <ArrowsLeftRight size={16} weight="bold" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
                Head-to-Head Duel
              </h3>
              <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#4B3FA3] ring-1 ring-[#E4DDD2] dark:bg-white/10 dark:text-[#C9C2FF] dark:ring-white/10">
                {sameWing ? "Same-Wing Rivalry" : "Cross-Wing Clash"}
              </span>
            </div>
            <p className="text-xs text-[#615A52] dark:text-[#B8B0C4]">
              Compare any two Rangers and see what it takes to flip the rank.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleSwap}
            title="Swap contenders"
            aria-label="Swap contenders"
            className="inline-flex h-8 items-center gap-1 rounded-full border border-[#E4DDD2] bg-white px-2.5 font-mono text-[11px] font-semibold text-[#4A453E] hover:text-[#1F1D1A] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4]"
          >
            <ArrowsLeftRight size={12} weight="bold" />
            <span>Swap</span>
          </button>
          <button
            type="button"
            onClick={handleRandomDuel}
            title="Random rivalry matchup"
            aria-label="Random rivalry matchup"
            className="inline-flex h-8 items-center gap-1 rounded-full border border-[#E4DDD2] bg-white px-2.5 font-mono text-[11px] font-semibold text-[#4A453E] hover:text-[#1F1D1A] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4]"
          >
            <Shuffle size={12} weight="bold" />
            <span>Random</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close compare mode"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E4DDD2] bg-white text-[#615A52] hover:text-[#1F1D1A] dark:border-white/10 dark:bg-[#262238] dark:text-[#B8B0C4]"
          >
            <X size={14} weight="bold" />
          </button>
        </div>
      </div>

      {/* Animated Tug-of-War Dominance Bar */}
      <div className="mt-4">
        <div className="flex justify-between font-mono text-[10px] font-bold text-[#615A52] dark:text-[#B8B0C4]">
          <span>{left.name.split(" ")[0]} ({leftPct}%)</span>
          <span>{right.name.split(" ")[0]} ({100 - leftPct}%)</span>
        </div>
        <div className="mt-1 flex h-2.5 w-full overflow-hidden rounded-full bg-[#EFE9DF] dark:bg-white/10">
          <div
            className="h-full bg-[#E55B3C] transition-all duration-300"
            style={{ width: `${leftPct}%` }}
          />
          <div
            className="h-full bg-[#4B3FA3] transition-all duration-300"
            style={{ width: `${100 - leftPct}%` }}
          />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 items-center gap-4 md:grid-cols-11">
        {/* Left Contender */}
        <div className="rounded-2xl border border-[#EAE3D8] bg-white p-4 dark:border-white/10 dark:bg-[#151221] md:col-span-5">
          <label
            htmlFor="duel-left"
            className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7C756B]"
          >
            Contender A
          </label>
          <select
            id="duel-left"
            value={left.id}
            onChange={(e) => setLeftId(e.target.value)}
            className="mt-1.5 h-9 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-2.5 text-sm font-semibold text-[#1F1D1A] focus:border-[#E55B3C] focus:outline-none dark:border-white/15 dark:bg-[#1E1B2C] dark:text-[#F8F5EF]"
          >
            {rangers.map((r) => (
              <option key={r.id} value={r.id}>
                #{r.rank} {r.name} ({r.points} pts)
              </option>
            ))}
          </select>

          <div className="mt-4 flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#FFEBE4] font-[family-name:var(--font-display)] text-sm font-bold text-[#C94426]">
              {getInitials(left.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                {left.name}
              </p>
              <p className="text-xs text-[#615A52] dark:text-[#B8B0C4]">
                {left.wing} - {leftLogs.length} awards · {leftBadges.length} badges
              </p>
            </div>
            <span className="font-mono text-2xl font-bold tabular-nums text-[#E55B3C]">
              {left.points}
            </span>
          </div>
        </div>

        {/* Center Versus Gap */}
        <div className="flex flex-col items-center justify-center text-center md:col-span-1">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#1F1D1A] font-mono text-xs font-bold text-white dark:bg-[#E55B3C]">
            VS
          </span>
        </div>

        {/* Right Contender */}
        <div className="rounded-2xl border border-[#EAE3D8] bg-white p-4 dark:border-white/10 dark:bg-[#151221] md:col-span-5">
          <label
            htmlFor="duel-right"
            className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7C756B]"
          >
            Contender B
          </label>
          <select
            id="duel-right"
            value={right.id}
            onChange={(e) => setRightId(e.target.value)}
            className="mt-1.5 h-9 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-2.5 text-sm font-semibold text-[#1F1D1A] focus:border-[#E55B3C] focus:outline-none dark:border-white/15 dark:bg-[#1E1B2C] dark:text-[#F8F5EF]"
          >
            {rangers.map((r) => (
              <option key={r.id} value={r.id}>
                #{r.rank} {r.name} ({r.points} pts)
              </option>
            ))}
          </select>

          <div className="mt-4 flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#ECE9FE] font-[family-name:var(--font-display)] text-sm font-bold text-[#4B3FA3]">
              {getInitials(right.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                {right.name}
              </p>
              <p className="text-xs text-[#615A52] dark:text-[#B8B0C4]">
                {right.wing} - {rightLogs.length} awards · {rightBadges.length} badges
              </p>
            </div>
            <span className="font-mono text-2xl font-bold tabular-nums text-[#4B3FA3] dark:text-[#C9C2FF]">
              {right.points}
            </span>
          </div>
        </div>
      </div>

      {/* Outcome Strip */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE3D8] bg-white/80 px-4 py-2.5 text-xs dark:border-white/10 dark:bg-[#151221]/80">
        {leader ? (
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
            <Crown size={14} weight="fill" className="text-[#E55B3C]" />
            <span>
              {leader.name} leads by {diff} pts
            </span>
          </span>
        ) : (
          <span className="font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
            Dead heat - tied at {left.points} pts
          </span>
        )}
        <span className="font-mono text-[#615A52] dark:text-[#B8B0C4]">
          {diff === 0
            ? "Next point award breaks the tie"
            : `~${tasksToCatchUp} standard (+25 pt) task${tasksToCatchUp > 1 ? "s" : ""} to overtake`}
        </span>
      </div>
    </div>
  );
}
