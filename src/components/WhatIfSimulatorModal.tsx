"use client";

import { useMemo, useState } from "react";
import { ArrowUp, Crown, Sliders, Sparkle, X } from "@phosphor-icons/react";
import type { Ranger } from "@/lib/types";

interface WhatIfSimulatorModalProps {
  open: boolean;
  onClose: () => void;
  rangers: Array<Ranger & { rank: number }>;
}

const MISSION_PRESETS = [
  { id: "photowalk", label: "Photo Walk Lead", pts: 30 },
  { id: "poster", label: "Event Poster Pack", pts: 25 },
  { id: "reel", label: "Recap Reel Edit", pts: 35 },
  { id: "aftermovie", label: "Fest Aftermovie", pts: 60 },
  { id: "workshop", label: "Workshop Mentor", pts: 40 },
  { id: "tech", label: "Tech / Web Ship", pts: 50 },
] as const;

export function WhatIfSimulatorModal({
  open,
  onClose,
  rangers,
}: WhatIfSimulatorModalProps) {
  const defaultId = rangers[Math.min(2, Math.max(0, rangers.length - 1))]?.id ?? "";
  const [selectedId, setSelectedId] = useState<string>(defaultId);
  const [selectedMissions, setSelectedMissions] = useState<string[]>([
    "poster",
    "reel",
  ]);
  const [customBonus, setCustomBonus] = useState<number>(0);

  const target = useMemo(
    () => rangers.find((r) => r.id === selectedId) ?? rangers[0],
    [rangers, selectedId]
  );

  const missionPoints = useMemo(
    () =>
      MISSION_PRESETS.filter((m) => selectedMissions.includes(m.id)).reduce(
        (sum, m) => sum + m.pts,
        0
      ),
    [selectedMissions]
  );

  const addedPoints = missionPoints + customBonus;

  const simulation = useMemo(() => {
    if (!target) return null;
    const simulatedScore = target.points + addedPoints;
    const virtualBoard = rangers
      .map((r) =>
        r.id === target.id ? { ...r, points: simulatedScore } : r
      )
      .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));

    const newRank =
      virtualBoard.findIndex((r) => r.id === target.id) + 1;
    const rankDelta = target.rank - newRank;
    const leader = virtualBoard[0];
    const gapToFirst =
      newRank === 1 ? 0 : Math.max(1, (leader?.points ?? 0) - simulatedScore + 1);

    return {
      simulatedScore,
      newRank,
      rankDelta,
      gapToFirst,
      topThreePreview: virtualBoard.slice(0, 3),
    };
  }, [target, addedPoints, rangers]);

  if (!open || !target || !simulation) return null;

  function toggleMission(id: string) {
    setSelectedMissions((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-6 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="What-If Rank Simulator"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-3xl border border-[#EAE3D8] bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-[#191625] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFEBE4] text-[#C94426] dark:bg-[#E55B3C]/20 dark:text-[#F7967D]">
              <Sliders size={20} weight="bold" />
            </span>
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
                What-If Rank Simulator
              </h3>
              <p className="text-xs text-[#615A52] dark:text-[#B8B0C4]">
                Simulate upcoming Pixels missions to see your projected rank jump.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close simulator"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E4DDD2] text-[#615A52] hover:text-[#1F1D1A] dark:border-white/10 dark:text-[#B8B0C4]"
          >
            <X size={14} weight="bold" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-12">
          <div className="space-y-4 md:col-span-7">
            <div>
              <label
                htmlFor="sim-ranger"
                className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7C756B]"
              >
                Select Ranger
              </label>
              <select
                id="sim-ranger"
                value={target.id}
                onChange={(e) => setSelectedId(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 text-sm font-semibold text-[#1F1D1A] focus:border-[#E55B3C] focus:outline-none dark:border-white/15 dark:bg-[#1E1B2C] dark:text-[#F8F5EF]"
              >
                {rangers.map((r) => (
                  <option key={r.id} value={r.id}>
                    #{r.rank} {r.name} ({r.points} pts)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7C756B]">
                Toggle Upcoming Missions
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {MISSION_PRESETS.map((mission) => {
                  const active = selectedMissions.includes(mission.id);
                  return (
                    <button
                      key={mission.id}
                      type="button"
                      onClick={() => toggleMission(mission.id)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        active
                          ? "border-[#E55B3C] bg-[#FFF3EC] text-[#1F1D1A] dark:bg-[#E55B3C]/20 dark:text-white"
                          : "border-[#E4DDD2] bg-[#FAF7F2] text-[#4A453E] hover:border-[#CFC5B6] dark:border-white/10 dark:bg-[#151221] dark:text-[#D4CEC4]"
                      }`}
                    >
                      <span className="truncate">{mission.label}</span>
                      <span className="ml-1.5 shrink-0 font-mono text-[#E55B3C]">
                        +{mission.pts}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-semibold uppercase tracking-wider text-[#7C756B]">
                  Extra Custom Bonus
                </span>
                <span className="font-mono font-bold text-[#E55B3C]">
                  +{customBonus} pts
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={200}
                step={5}
                value={customBonus}
                onChange={(e) => setCustomBonus(Number(e.target.value))}
                className="mt-2 w-full accent-[#E55B3C]"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#F4C4AD] bg-gradient-to-br from-[#FFF5EE] via-white to-[#F3EEFF] p-5 dark:border-[#E55B3C]/35 dark:from-[#261E2B] dark:via-[#1E1B2C] dark:to-[#232038] md:col-span-5">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#C94426] dark:bg-white/10 dark:text-[#F7967D]">
                <Sparkle size={12} weight="fill" />
                <span>Projected Outcome</span>
              </span>

              <div className="mt-4 flex items-baseline justify-between">
                <div>
                  <p className="text-xs text-[#615A52] dark:text-[#B8B0C4]">
                    Projected Rank
                  </p>
                  <p className="font-mono text-4xl font-bold text-[#1F1D1A] dark:text-white">
                    #{simulation.newRank}
                  </p>
                </div>
                {simulation.rankDelta > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF7EF] px-3 py-1 font-mono text-xs font-bold text-[#1D7A46] dark:bg-emerald-500/20 dark:text-emerald-300">
                    <ArrowUp size={13} weight="bold" />
                    <span>+{simulation.rankDelta} spot{simulation.rankDelta > 1 ? "s" : ""}</span>
                  </span>
                ) : (
                  <span className="rounded-full bg-[#EFE9DF] px-3 py-1 font-mono text-xs font-semibold text-[#615A52] dark:bg-white/10 dark:text-[#B8B0C4]">
                    Same Rank
                  </span>
                )}
              </div>

              <div className="mt-4 rounded-xl border border-[#EAE3D8] bg-white/85 p-3 dark:border-white/10 dark:bg-[#151221]/80">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#615A52] dark:text-[#B8B0C4]">
                    Simulated Score
                  </span>
                  <span className="font-mono text-base font-bold text-[#E55B3C]">
                    {simulation.simulatedScore} pts (+{addedPoints})
                  </span>
                </div>
                <p className="mt-1.5 font-mono text-[11px] text-[#7C756B] dark:text-[#9890A6]">
                  {simulation.newRank === 1
                    ? "Claims the #1 Apex Ranger crown!"
                    : `Needs +${simulation.gapToFirst} more pts to take #1`}
                </p>
              </div>
            </div>

            <div className="mt-4 border-t border-[#EAE3D8] pt-3 dark:border-white/10">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7C756B]">
                Simulated Top 3
              </p>
              <div className="mt-2 space-y-1.5">
                {simulation.topThreePreview.map((r, i) => (
                  <div
                    key={r.id}
                    className={`flex items-center justify-between rounded-lg px-2.5 py-1 text-xs ${
                      r.id === target.id
                        ? "bg-[#E55B3C] font-bold text-white"
                        : "bg-white/75 text-[#1F1D1A] dark:bg-white/5 dark:text-[#E7E1F2]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      {i === 0 ? <Crown size={12} weight="fill" /> : null}
                      <span>
                        #{i + 1} {r.name.split(" ")[0]}
                      </span>
                    </span>
                    <span className="font-mono font-bold">{r.points}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
