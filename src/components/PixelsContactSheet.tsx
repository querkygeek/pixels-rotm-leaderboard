"use client";

import { useState } from "react";
import {
  Camera,
  Check,
  Printer,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { useDesignStudio } from "@/lib/designStudio";
import { getInitials } from "@/lib/format";
import type { BuiraEntry, Ranger } from "@/lib/types";
import { getWingVisualMeta } from "@/lib/wingTheme";
import type { SelectedShowcaseEntry } from "./CollectorCardModal";

interface PixelsContactSheetProps {
  cycleTitle: string;
  rangers: Array<Ranger & { rank: number }>;
  buiras: Array<BuiraEntry & { rank: number }>;
  totalClubPoints: number;
  onSelectEntry: (entry: SelectedShowcaseEntry) => void;
}

export function PixelsContactSheet({
  cycleTitle,
  rangers,
  buiras,
  totalClubPoints,
  onSelectEntry,
}: PixelsContactSheetProps) {
  const studio = useDesignStudio();
  const [copiedWa, setCopiedWa] = useState(false);

  const topSix = rangers.slice(0, 6);
  if (topSix.length === 0) return null;

  // Exposure meter position based on club points progress toward 2000pt club milestone
  const evRatio = Math.min(1, Math.max(0.08, totalClubPoints / 2000));

  async function handleCopyWhatsApp() {
    const lines = [
      `📸 *PIXELS CLUB NITA - ${cycleTitle} Standings*`,
      "",
      ...rangers.slice(0, 10).map((r) => {
        const prefix =
          r.rank === 1 ? "👑" : r.rank === 2 ? "🥈" : r.rank === 3 ? "🥉" : `#${r.rank}`;
        return `${prefix} *${r.name}* (${r.wing}) - ${r.points} pts`;
      }),
    ];
    if (buiras[0]) {
      lines.push("", `🏅 *Buira #1:* ${buiras[0].name} (${buiras[0].points} pts)`);
    }
    const text = lines.join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedWa(true);
      setTimeout(() => setCopiedWa(false), 2200);
    } catch {
      window.prompt("Copy standings for WhatsApp:", text);
    }
  }

  return (
    <section id="contact-sheet" className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12">
      <div className="passion-card-shadow rounded-3xl border border-[#EAE3D8] bg-white p-4 dark:border-white/10 dark:bg-[#1E1B2C] sm:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF7F2] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#4A453E] ring-1 ring-[#E4DDD2] dark:bg-[#262238] dark:text-[#D4CEC4] dark:ring-white/10">
              <Camera size={13} weight="bold" className="text-[#E55B3C]" />
              <span>35mm Polaroid Contact Sheet</span>
            </span>
            <h2 className="mt-2.5 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-3xl">
              Top Frames of {cycleTitle}
            </h2>
          </div>

          {/* Exposure Meter + Quick Share/Print */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="hidden items-center gap-2 rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 py-1.5 dark:border-white/10 dark:bg-[#151221] sm:flex">
              <span className="font-mono text-[10px] font-bold text-[#7C756B]">
                EV
              </span>
              <div className="relative h-1.5 w-24 rounded-full bg-[#E4DDD2] dark:bg-white/15">
                <div
                  className="absolute top-1/2 h-3 w-1.5 -translate-y-1/2 rounded-sm bg-[#E55B3C] transition-all duration-500"
                  style={{ left: `calc(${Math.round(evRatio * 100)}% - 3px)` }}
                />
              </div>
              <span className="font-mono text-[10px] font-bold text-[#1F1D1A] dark:text-white">
                +{((evRatio * 2)).toFixed(1)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyWhatsApp()}
              className="no-print inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 font-mono text-xs font-semibold text-[#1F1D1A] transition-colors hover:bg-white dark:border-white/10 dark:bg-[#262238] dark:text-[#F8F5EF] dark:hover:bg-[#312C48] sm:h-9"
            >
              {copiedWa ? (
                <>
                  <Check size={14} weight="bold" className="text-[#1D7A46]" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <WhatsappLogo size={15} weight="duotone" className="text-[#1D7A46]" />
                  <span>WhatsApp Copy</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 font-mono text-xs font-semibold text-[#1F1D1A] transition-colors hover:bg-white dark:border-white/10 dark:bg-[#262238] dark:text-[#F8F5EF] dark:hover:bg-[#312C48] sm:h-9"
            >
              <Printer size={14} weight="bold" />
              <span>Poster Print</span>
            </button>
          </div>
        </div>

        {/* Horizontal Polaroid Frames */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {topSix.map((ranger, idx) => {
            const meta = getWingVisualMeta(ranger.wing);
            const tiltClass =
              idx % 2 === 0 ? "-rotate-1 hover:rotate-0" : "rotate-1 hover:rotate-0";

            return (
              <button
                key={ranger.id}
                type="button"
                onClick={() =>
                  onSelectEntry({
                    kind: "ranger",
                    item: ranger,
                    rank: ranger.rank,
                  })
                }
                className={`group relative rounded-2xl border border-[#EAE3D8] bg-[#FDFBF7] p-2.5 pb-3.5 text-left shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md dark:border-white/15 dark:bg-[#151221] ${tiltClass}`}
              >
                <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#16132B] via-[#28204B] to-[#6B3B5B]">
                  <span
                    className="font-[family-name:var(--font-display)] text-2xl font-bold text-white"
                    style={{ textShadow: "0 2px 12px rgba(0,0,0,0.4)" }}
                  >
                    {getInitials(ranger.name)}
                  </span>

                  {/* Frame Code */}
                  <span className="absolute left-2 top-2 rounded bg-black/55 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#FBC59F]">
                    0{idx + 1}A
                  </span>

                  {/* Hover Green Autofocus Bracket */}
                  <span className="pointer-events-none absolute inset-2.5 rounded-lg border border-emerald-400/0 transition-all duration-150 group-hover:border-emerald-400/90">
                    <span className="absolute -top-2 right-1 rounded bg-emerald-500 px-1 font-mono text-[8px] font-bold text-black opacity-0 transition-opacity group-hover:opacity-100">
                      AF
                    </span>
                  </span>
                </div>

                <div className="mt-2.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-bold text-[#E55B3C]">
                      #{ranger.rank}
                    </span>
                    <span className="font-mono text-[10px] font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                      {ranger.points} pts
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                    {ranger.name}
                  </p>
                  {studio.showExif ? (
                    <p className="mt-0.5 truncate font-mono text-[9px] text-[#7C756B] dark:text-[#9890A6]">
                      {meta.exifTag}
                    </p>
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
