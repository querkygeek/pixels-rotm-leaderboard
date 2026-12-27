"use client";

import { useMemo } from "react";
import { Crown, Fire } from "@phosphor-icons/react";
import { CLUB_WINGS, type Ranger } from "@/lib/types";

interface WingStanding {
  wing: string;
  totalPoints: number;
  memberCount: number;
  avgPoints: number;
  mvp: Ranger | null;
}

interface WingWarSectionProps {
  rangers: Ranger[];
  selectedWing: string;
  onSelectWing: (wing: string) => void;
}

export function WingWarSection({
  rangers,
  selectedWing,
  onSelectWing,
}: WingWarSectionProps) {
  const standings = useMemo<WingStanding[]>(() => {
    const map = new Map<string, Ranger[]>();
    for (const wing of CLUB_WINGS) {
      map.set(wing, []);
    }
    for (const ranger of rangers) {
      const list = map.get(ranger.wing) ?? [];
      list.push(ranger);
      map.set(ranger.wing, list);
    }

    return Array.from(map.entries())
      .map(([wing, members]) => {
        const totalPoints = members.reduce((sum, m) => sum + m.points, 0);
        const sorted = [...members].sort((a, b) => b.points - a.points);
        return {
          wing,
          totalPoints,
          memberCount: members.length,
          avgPoints:
            members.length > 0 ? Math.round(totalPoints / members.length) : 0,
          mvp: sorted[0] ?? null,
        };
      })
      .sort((a, b) => b.totalPoints - a.totalPoints || b.avgPoints - a.avgPoints);
  }, [rangers]);

  const maxPoints = Math.max(1, standings[0]?.totalPoints ?? 1);
  const leadingWing = standings[0];

  if (rangers.length === 0) return null;

  return (
    <section id="wing-war" className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12">
      <div className="passion-card-shadow rounded-3xl border border-[#EAE3D8] bg-white p-4 dark:border-white/10 dark:bg-[#1E1B2C] sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEBE4] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#C94426] dark:bg-[#E55B3C]/20 dark:text-[#F7967D]">
              <Fire size={13} weight="fill" />
              <span>Inter-Wing Championship</span>
            </span>
            <h2 className="mt-2.5 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-3xl">
              Wing Power War
            </h2>
            <p className="mt-1 text-sm text-[#615A52] dark:text-[#B8B0C4]">
              Combined club points across all 6 Pixels wings. Click any wing to
              filter the standings.
            </p>
          </div>

          {leadingWing && leadingWing.totalPoints > 0 ? (
            <div className="inline-flex items-center gap-2.5 rounded-2xl border border-[#F4C4AD] bg-[#FFF5EE] px-4 py-2.5 dark:border-[#E55B3C]/35 dark:bg-[#271F2C]">
              <Crown size={18} weight="fill" className="text-[#E55B3C]" />
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7C756B] dark:text-[#B8B0C4]">
                  Leading Wing
                </p>
                <p className="text-sm font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                  {leadingWing.wing}{" "}
                  <span className="font-mono text-[#E55B3C]">
                    ({leadingWing.totalPoints} pts)
                  </span>
                </p>
              </div>
            </div>
          ) : null}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-6 sm:gap-3.5 lg:grid-cols-3">
          {standings.map((item, idx) => {
            const pct = Math.max(
              item.totalPoints > 0 ? 6 : 0,
              Math.round((item.totalPoints / maxPoints) * 100)
            );
            const isLeader = idx === 0 && item.totalPoints > 0;
            const isFiltered = selectedWing === item.wing;

            return (
              <button
                key={item.wing}
                type="button"
                onClick={() => {
                  onSelectWing(isFiltered ? "All" : item.wing);
                  document
                    .getElementById("standings")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className={`group rounded-2xl border p-3 text-left transition-[transform,border-color,background-color] duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.99] sm:p-4 ${
                  isFiltered
                    ? "border-[#E55B3C] bg-[#FFF5EE] dark:border-[#E55B3C] dark:bg-[#291F2C]"
                    : isLeader
                      ? "border-[#F4C4AD] bg-[#FFFBF8] dark:border-[#E55B3C]/40 dark:bg-[#231D2D]"
                      : "border-[#EFE9DF] bg-[#FDFBF7] hover:border-[#D9CFC1] dark:border-white/10 dark:bg-[#151221]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                        isLeader
                          ? "bg-[#E55B3C] text-white"
                          : "bg-[#EFE9DF] text-[#4A453E] dark:bg-white/10 dark:text-[#D4CEC4]"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                      {item.wing}
                    </span>
                  </div>
                  <span className="font-mono text-base font-bold tabular-nums text-[#E55B3C] dark:text-[#F27A5E]">
                    {item.totalPoints}{" "}
                    <span className="text-[11px] font-medium text-[#7C756B]">
                      pts
                    </span>
                  </span>
                </div>

                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EFE9DF] dark:bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isLeader
                        ? "bg-gradient-to-r from-[#E55B3C] to-[#F59E6C]"
                        : "bg-[#4B3FA3] dark:bg-[#8E82EE]"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 font-mono text-[11px] text-[#615A52] dark:text-[#9890A6]">
                  <span>
                    {item.memberCount} Ranger{item.memberCount === 1 ? "" : "s"} ·{" "}
                    {item.avgPoints} avg
                  </span>
                  {item.mvp ? (
                    <span className="truncate font-semibold text-[#1F1D1A] dark:text-[#E7E1F2]">
                      MVP: {item.mvp.name.split(" ")[0]}
                    </span>
                  ) : (
                    <span>Open Wing</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
