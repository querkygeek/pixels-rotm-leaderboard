"use client";

import { useMemo, useState } from "react";
import { ArrowsLeftRight, Crown, X } from "@phosphor-icons/react";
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

  return (
    <div className="mt-6 rounded-2xl border border-[#F4C4AD] bg-gradient-to-br from-[#FFF5EE] via-white to-[#F3EEFF] p-5 dark:border-[#E55B3C]/35 dark:from-[#261E2B] dark:via-[#1E1B2C] dark:to-[#232038]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#E55B3C] text-white">
            <ArrowsLeftRight size={16} weight="bold" />
          </span>
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
              Head-to-Head Duel
            </h3>
            <p className="text-xs text-[#615A52] dark:text-[#B8B0C4]">
              Compare any two Rangers and see what it takes to flip the rank.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close compare mode"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E4DDD2] bg-white text-[#615A52] hover:text-[#1F1D1A] dark:border-white/10 dark:bg-[#262238] dark:text-[#B8B0C4]"
        >
          <X size={14} weight="bold" />
        </button>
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
                {left.wing} - {leftLogs.length} logged awards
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
                {right.wing} - {rightLogs.length} logged awards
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
