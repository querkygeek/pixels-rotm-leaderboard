"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Fire,
  Heart,
  Lightning,
  MoonStars,
  RocketLaunch,
  Shuffle,
  Trophy,
} from "@phosphor-icons/react";
import { getMomentumPoints } from "@/lib/studio-utils";
import type { BuiraEntry, PointLog, Ranger } from "@/lib/types";

const HYPE_TEMPLATES = [
  "{name} is shooting RAW at f/1.2 while everyone else is still looking for the lens cap ({pts} pts).",
  "Warning: {name} from {wing} has entered unstoppable Golden Hour mode ({pts} pts on the board).",
  "If {name} drops one more event edit, the Pixels scoreboard server might overheat ({pts} pts).",
  "{wing} wing sleeping peacefully tonight because {name} is carrying {pts} pts on pure caffeine.",
];

const ROAST_TEMPLATES = [
  "Rumour says {name} takes 400 burst shots just to post one story from NIT Agartala Knowledge Park ({pts} pts).",
  "{name} promised 'exporting in 5 mins' three hours ago in the club room ({pts} pts in {wing}).",
  "Buira Council confirms {name} owns more SD cards than clean shirts right now ({pts} pts).",
  "Photoshop crashed twice, Premiere froze once, and {name} still bagged {pts} pts somehow.",
];

export function SuperlativesSection({
  rangers,
  buiras,
  logs,
  cheers,
  predictions,
}: {
  rangers: Array<Ranger & { rank: number }>;
  buiras: Array<BuiraEntry & { rank: number }>;
  logs: PointLog[];
  cheers: Record<string, number>;
  predictions: Record<string, number>;
}) {
  const allMembers = useMemo(
    () => [
      ...rangers.map((r) => ({ ...r, kind: "Ranger" as const })),
      ...buiras.map((b) => ({ ...b, kind: "Buira" as const })),
    ],
    [rangers, buiras]
  );

  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    () => allMembers[0]?.id ?? ""
  );
  const [tone, setTone] = useState<"hype" | "roast">("hype");
  const [lineSeed, setLineSeed] = useState(0);
  const [copied, setCopied] = useState(false);

  const superlatives = useMemo(() => {
    const rocket = [...rangers].sort(
      (a, b) =>
        getMomentumPoints(b.id, logs, 7) - getMomentumPoints(a.id, logs, 7)
    )[0];
    const rocketPts = rocket ? getMomentumPoints(rocket.id, logs, 7) : 0;

    const countMap = new Map<string, { name: string; count: number }>();
    const lateMap = new Map<string, { name: string; pts: number }>();
    let biggestLog: PointLog | null = null;

    for (const log of logs) {
      if (log.delta > 0) {
        const cur = countMap.get(log.rangerId) ?? {
          name: log.rangerName,
          count: 0,
        };
        cur.count += 1;
        countMap.set(log.rangerId, cur);

        if (!biggestLog || log.delta > biggestLog.delta) {
          biggestLog = log;
        }

        const createdMs = new Date(log.createdAt).getTime();
        const hour = Number.isNaN(createdMs)
          ? 12
          : new Date(createdMs + 330 * 60 * 1000).getUTCHours();
        if (hour >= 21 || hour <= 5) {
          const curLate = lateMap.get(log.rangerId) ?? {
            name: log.rangerName,
            pts: 0,
          };
          curLate.pts += log.delta;
          lateMap.set(log.rangerId, curLate);
        }
      }
    }

    const grindWinner = Array.from(countMap.values()).sort(
      (a, b) => b.count - a.count
    )[0];
    const nightOwl = Array.from(lateMap.values()).sort(
      (a, b) => b.pts - a.pts
    )[0];

    const darling = [...allMembers].sort((a, b) => {
      const scoreB = (cheers[b.id] ?? 0) + (predictions[b.id] ?? 0);
      const scoreA = (cheers[a.id] ?? 0) + (predictions[a.id] ?? 0);
      return scoreB - scoreA;
    })[0];
    const darlingTotal = darling
      ? (cheers[darling.id] ?? 0) + (predictions[darling.id] ?? 0)
      : 0;

    return { rocket, rocketPts, grindWinner, biggestLog, nightOwl, darling, darlingTotal };
  }, [rangers, allMembers, logs, cheers, predictions]);

  const activeMember =
    allMembers.find((m) => m.id === selectedMemberId) ?? allMembers[0] ?? null;

  const generatedBlurb = useMemo(() => {
    if (!activeMember) return "Add club members in the Admin Portal to generate hype lines.";
    const list = tone === "hype" ? HYPE_TEMPLATES : ROAST_TEMPLATES;
    const raw = list[lineSeed % list.length];
    return raw
      .replace(/\{name\}/g, activeMember.name)
      .replace(/\{wing\}/g, activeMember.wing)
      .replace(/\{pts\}/g, String(activeMember.points));
  }, [activeMember, tone, lineSeed]);

  async function handleCopyBlurb() {
    if (!activeMember) return;
    const text = `📸 *Pixels Club NITA (${activeMember.kind} #${activeMember.rank})*\n${generatedBlurb}\nCheck standings: ${window.location.origin}/?card=${encodeURIComponent(activeMember.id)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy club shoutout:", text);
    }
  }

  if (allMembers.length === 0) return null;

  return (
    <section id="superlatives" className="mx-auto max-w-6xl px-4 pb-8 pt-4 sm:px-6 sm:pb-10 sm:pt-6">
      <div className="rounded-3xl border border-[#EAE3D8] bg-[#FAF7F2] p-4 dark:border-white/10 dark:bg-[#171424] sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFEAFD] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#4B3FA3] dark:bg-[#2D274A] dark:text-[#C9C2FF]">
              <Trophy size={13} weight="fill" />
              <span>Automated Club Honors</span>
            </span>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-3xl">
              Club Superlatives &amp; Hype Studio
            </h2>
          </div>
        </div>

        {/* 5 Live Superlative Badges */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-5">
          <SuperlativeTile
            icon={<RocketLaunch size={16} weight="duotone" className="text-[#E55B3C]" />}
            badge="Rocket Climber"
            winner={superlatives.rocket?.name ?? "Open"}
            detail={
              superlatives.rocketPts > 0
                ? `+${superlatives.rocketPts} pts in 7d`
                : "Awaiting sprint"
            }
          />
          <SuperlativeTile
            icon={<Fire size={16} weight="duotone" className="text-[#F59E0B]" />}
            badge="Iron Grind"
            winner={superlatives.grindWinner?.name ?? "Open"}
            detail={
              superlatives.grindWinner
                ? `${superlatives.grindWinner.count} logged awards`
                : "No logs yet"
            }
          />
          <SuperlativeTile
            icon={<Lightning size={16} weight="fill" className="text-[#1D7A46]" />}
            badge="Haymaker Drop"
            winner={superlatives.biggestLog?.rangerName ?? "Open"}
            detail={
              superlatives.biggestLog
                ? `+${superlatives.biggestLog.delta} pts single hit`
                : "No spike yet"
            }
          />
          <SuperlativeTile
            icon={<Heart size={16} weight="fill" className="text-[#E55B3C]" />}
            badge="People's Choice"
            winner={superlatives.darling?.name ?? "Open"}
            detail={`${superlatives.darlingTotal} cheers + picks`}
          />
          <SuperlativeTile
            icon={<MoonStars size={16} weight="duotone" className="text-[#4B3FA3]" />}
            badge="Night Owl Shift"
            winner={superlatives.nightOwl?.name ?? "Early Birds"}
            detail={
              superlatives.nightOwl
                ? `+${superlatives.nightOwl.pts} pts after 9 PM`
                : "All daytime shoots"
            }
          />
        </div>

        {/* Interactive Club Shoutout / Roast Generator */}
        <div className="mt-5 rounded-2xl border border-[#EAE3D8] bg-white p-4 dark:border-white/10 dark:bg-[#1E1B2C] sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <select
                value={activeMember?.id ?? ""}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                aria-label="Choose member for club shoutout"
                className="h-10 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 text-xs font-semibold text-[#1F1D1A] dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF] sm:h-9 sm:w-auto"
              >
                {allMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.kind} #{m.rank} - {m.name} ({m.points} pts)
                  </option>
                ))}
              </select>

              <div className="inline-flex w-fit rounded-full border border-[#E4DDD2] bg-[#FAF7F2] p-0.5 dark:border-white/10 dark:bg-[#151221]">
                <button
                  type="button"
                  onClick={() => setTone("hype")}
                  className={`h-8 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold ${
                    tone === "hype"
                      ? "bg-[#E55B3C] text-white"
                      : "text-[#615A52] dark:text-[#B8B0C4]"
                  }`}
                >
                  Hype Mode
                </button>
                <button
                  type="button"
                  onClick={() => setTone("roast")}
                  className={`h-8 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold ${
                    tone === "roast"
                      ? "bg-[#1F1D1A] text-white dark:bg-[#4B3FA3]"
                      : "text-[#615A52] dark:text-[#B8B0C4]"
                  }`}
                >
                  Club Roast
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <button
                type="button"
                onClick={() => setLineSeed((s) => s + 1)}
                className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#E4DDD2] bg-[#FAF7F2] px-3.5 font-mono text-xs font-semibold text-[#1F1D1A] hover:border-[#E55B3C] dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF] sm:h-9"
              >
                <Shuffle size={13} weight="bold" />
                <span>Shuffle Line</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyBlurb()}
                className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#1F1D1A] px-3.5 font-mono text-xs font-semibold text-white dark:bg-[#E55B3C] sm:h-9"
              >
                {copied ? <Check size={13} weight="bold" /> : <Copy size={13} weight="bold" />}
                <span>{copied ? "Copied!" : "Copy Shoutout"}</span>
              </button>
            </div>
          </div>

          <p className="mt-3 rounded-xl border border-dashed border-[#DFD7CA] bg-[#FAF7F2] px-4 py-3 font-mono text-xs leading-relaxed text-[#1F1D1A] dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF]">
            {generatedBlurb}
          </p>
        </div>
      </div>
    </section>
  );
}

function SuperlativeTile({
  icon,
  badge,
  winner,
  detail,
}: {
  icon: React.ReactNode;
  badge: string;
  winner: string;
  detail: string;
}) {
  return (
    <div className="rounded-2xl border border-[#EAE3D8] bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#1E1B2C]">
      <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7C756B] dark:text-[#9890A6]">
        {icon}
        <span>{badge}</span>
      </div>
      <p className="mt-2 truncate font-[family-name:var(--font-display)] text-base font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
        {winner}
      </p>
      <p className="mt-0.5 font-mono text-[11px] font-semibold text-[#E55B3C] dark:text-[#F27A5E]">
        {detail}
      </p>
    </div>
  );
}
