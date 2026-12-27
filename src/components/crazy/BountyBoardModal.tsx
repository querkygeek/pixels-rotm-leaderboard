"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Lightning, Target, X } from "@phosphor-icons/react";
import { getEarnedMilestones } from "@/lib/studio-utils";
import type { Ranger } from "@/lib/types";

const BOUNTIES = [
  { id: "aftermovie", title: "Fest Aftermovie Edit Cut", pts: 40, wing: "Video & Editing" },
  { id: "astro", title: "NITA Campus Night Astro Stack", pts: 35, wing: "Photography" },
  { id: "workshop", title: "Freshers Lightroom / Figma Mentor", pts: 30, wing: "Design" },
  { id: "photowalk", title: "Golden Hour Photowalk Coverage", pts: 25, wing: "Photography" },
  { id: "poster", title: "24h Event Poster Series", pts: 20, wing: "Design" },
  { id: "reel", title: "Club Behind-the-Scenes Reel", pts: 15, wing: "Cinematography" },
];

export function BountyBoardModal({
  open,
  onClose,
  rangers,
}: {
  open: boolean;
  onClose: () => void;
  rangers: Array<Ranger & { rank: number }>;
}) {
  const [selectedId, setSelectedId] = useState<string>(
    () => rangers[1]?.id ?? rangers[0]?.id ?? ""
  );
  const [checkedIds, setCheckedIds] = useState<string[]>(["photowalk"]);
  const [copied, setCopied] = useState(false);

  const bonusTotal = useMemo(
    () =>
      BOUNTIES.filter((b) => checkedIds.includes(b.id)).reduce(
        (sum, b) => sum + b.pts,
        0
      ),
    [checkedIds]
  );

  const projection = useMemo(() => {
    const target = rangers.find((r) => r.id === selectedId) ?? rangers[0];
    if (!target) return null;
    const projected = target.points + bonusTotal;
    const sorted = rangers
      .map((r) => ({
        id: r.id,
        points: r.id === target.id ? projected : r.points,
      }))
      .sort((a, b) => b.points - a.points);
    const nextRank = sorted.findIndex((x) => x.id === target.id) + 1;
    const leaderPts = rangers[0]?.points ?? 0;
    const neededToFirst = Math.max(0, leaderPts + 1 - target.points);
    const unlocked = getEarnedMilestones(projected);
    return { target, projected, nextRank, neededToFirst, unlocked };
  }, [rangers, selectedId, bonusTotal]);

  if (!open) return null;

  function toggleBounty(id: string) {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleCopyPitch() {
    if (!projection) return;
    const selectedNames = BOUNTIES.filter((b) => checkedIds.includes(b.id))
      .map((b) => `${b.title} (+${b.pts})`)
      .join(", ");
    const text = `🎯 Pixels Bounty Plan for ${projection.target.name}: Taking ${selectedNames || "custom missions"} (+${bonusTotal} pts) to hit ${projection.projected} pts (Projected #${projection.nextRank})!`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy bounty claim pitch:", text);
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#16132B]/75 p-3 backdrop-blur-sm sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Pixels Quest & Bounty Board"
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#EAE3D8] bg-[#FDFBF7] shadow-2xl dark:border-white/15 dark:bg-[#1A1727]"
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#EAE3D8] bg-white px-4 py-3.5 dark:border-white/10 dark:bg-[#151221] sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF7EF] text-[#1D7A46] dark:bg-emerald-500/15 dark:text-emerald-300">
              <Target size={18} weight="bold" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate font-[family-name:var(--font-display)] text-base font-bold text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-lg">
                Steal #1 Quest &amp; Bounty Board
              </h3>
              <p className="truncate font-mono text-[11px] text-[#7C756B] dark:text-[#9890A6]">
                Stack Pixels Club missions and calculate your climb
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Bounty Board"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E4DDD2] bg-[#FAF7F2] text-[#615A52] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4]"
          >
            <X size={15} weight="bold" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          {projection ? (
            <>
              <div className="flex flex-col gap-3 rounded-2xl border border-[#EAE3D8] bg-white p-4 dark:border-white/10 dark:bg-[#151221] sm:flex-row sm:items-center sm:justify-between">
                <select
                  value={projection.target.id}
                  onChange={(e) => setSelectedId(e.target.value)}
                  aria-label="Select Ranger for bounty planner"
                  className="h-9 rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 text-xs font-semibold text-[#1F1D1A] dark:border-white/15 dark:bg-[#1E1B2C] dark:text-[#F8F5EF]"
                >
                  {rangers.map((r) => (
                    <option key={r.id} value={r.id}>
                      #{r.rank} {r.name} ({r.points} pts)
                    </option>
                  ))}
                </select>
                <div className="font-mono text-xs font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                  #{projection.target.rank} ({projection.target.points} pts) -&gt;{" "}
                  <span className="text-[#E55B3C]">
                    #{projection.nextRank} ({projection.projected} pts)
                  </span>
                </div>
              </div>

              {projection.target.rank > 1 ? (
                <p className="rounded-xl bg-[#FFEBE4] px-3.5 py-2 font-mono text-xs font-semibold text-[#C94426] dark:bg-[#E55B3C]/20 dark:text-[#F7967D]">
                  Target to dethrone #1: need +{projection.neededToFirst} pts (about{" "}
                  {Math.ceil(projection.neededToFirst / 25)} Photowalks or{" "}
                  {Math.ceil(projection.neededToFirst / 40)} Aftermovie cuts)
                </p>
              ) : null}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {BOUNTIES.map((bounty) => {
                  const checked = checkedIds.includes(bounty.id);
                  return (
                    <button
                      key={bounty.id}
                      type="button"
                      onClick={() => toggleBounty(bounty.id)}
                      className={`flex items-center justify-between gap-2 rounded-2xl border p-3.5 text-left transition-colors ${
                        checked
                          ? "border-[#E55B3C] bg-[#FFF8F3] dark:border-[#E55B3C]/60 dark:bg-[#271F2C]"
                          : "border-[#EAE3D8] bg-white hover:border-[#CFC5B6] dark:border-white/10 dark:bg-[#151221]"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                          {bounty.title}
                        </p>
                        <p className="font-mono text-[10px] text-[#7C756B]">
                          {bounty.wing}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 font-mono text-xs font-bold ${
                          checked
                            ? "bg-[#E55B3C] text-white"
                            : "bg-[#EAF7EF] text-[#1D7A46] dark:bg-emerald-500/15 dark:text-emerald-300"
                        }`}
                      >
                        <Lightning size={11} weight="fill" />
                        <span>+{bounty.pts}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE3D8] pt-3 dark:border-white/10">
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-[#615A52] dark:text-[#B8B0C4]">
                  <span>Milestones unlocked:</span>
                  {projection.unlocked.length > 0 ? (
                    projection.unlocked.map((m) => (
                      <span
                        key={m.code}
                        className="rounded-full bg-[#EFEAFD] px-2 py-0.5 font-bold text-[#4B3FA3] dark:bg-[#2D274A] dark:text-[#C9C2FF]"
                      >
                        {m.code}
                      </span>
                    ))
                  ) : (
                    <span>Keep stacking</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopyPitch()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1F1D1A] px-4 font-mono text-xs font-bold text-white dark:bg-[#E55B3C]"
                >
                  {copied ? <Check size={13} weight="bold" /> : <Copy size={13} weight="bold" />}
                  <span>{copied ? "Copied!" : "Copy Claim Pitch"}</span>
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-[#7C756B]">Add Rangers first to plan quests.</p>
          )}
        </div>
      </div>
    </div>
  );
}
