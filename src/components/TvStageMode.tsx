"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  CaretLeft,
  CaretRight,
  Crown,
  Lightning,
  Medal,
  Pause,
  Play,
  X,
} from "@phosphor-icons/react";
import { formatRelativeTime, getInitials } from "@/lib/format";
import { CLUB_WINGS, type BuiraEntry, type PointLog, type Ranger } from "@/lib/types";

interface TvStageModeProps {
  open: boolean;
  onClose: () => void;
  cycleTitle: string;
  rangers: Array<Ranger & { rank: number }>;
  buiras: Array<BuiraEntry & { rank: number }>;
  logs: PointLog[];
  cheers: Record<string, number>;
}

const SLIDE_TITLES = [
  "Apex #1 Spotlight",
  "Top 3 Podium",
  "Inter-Wing War",
  "Buira & Live Pulse",
] as const;

export function TvStageMode({
  open,
  onClose,
  cycleTitle,
  rangers,
  buiras,
  logs,
  cheers,
}: TvStageModeProps) {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  const wingStandings = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of CLUB_WINGS) map.set(w, 0);
    for (const r of rangers) {
      map.set(r.wing, (map.get(r.wing) ?? 0) + r.points);
    }
    return Array.from(map.entries())
      .map(([wing, pts]) => ({ wing, pts }))
      .sort((a, b) => b.pts - a.pts);
  }, [rangers]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setSlide((s) => (s + 1) % SLIDE_TITLES.length);
      if (e.key === "ArrowLeft")
        setSlide((s) => (s - 1 + SLIDE_TITLES.length) % SLIDE_TITLES.length);
      if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || paused) return;
    const timer = setInterval(() => {
      setSlide((s) => (s + 1) % SLIDE_TITLES.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [open, paused]);

  if (!open) return null;

  const leader = rangers[0];
  const topThree = rangers.slice(0, 3);
  const topBuira = buiras[0];
  const maxWingPts = Math.max(1, wingStandings[0]?.pts ?? 1);

  return (
    <div
      className="passion-hero-bg fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto p-6 text-white sm:p-10"
      role="dialog"
      aria-modal="true"
      aria-label="Pixels Club Room TV Stage Mode"
    >
      {/* Top Broadcast Header */}
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Image
            src="/images/pixels-mark-white.png"
            alt="Pixels Club"
            width={36}
            height={36}
            className="h-9 w-9 object-contain"
          />
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#FBC59F]">
              PIXELS LIVE STAGE · {cycleTitle}
            </p>
            <p className="text-sm font-semibold text-white/90">
              {SLIDE_TITLES[slide]}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setSlide((s) => (s - 1 + SLIDE_TITLES.length) % SLIDE_TITLES.length)
            }
            aria-label="Previous slide"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white hover:bg-white/20"
          >
            <CaretLeft size={16} weight="bold" />
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Resume slideshow" : "Pause slideshow"}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 font-mono text-xs font-semibold text-white hover:bg-white/20"
          >
            {paused ? <Play size={14} weight="fill" /> : <Pause size={14} weight="fill" />}
            <span>{paused ? "Paused" : "Auto 8s"}</span>
          </button>
          <button
            type="button"
            onClick={() => setSlide((s) => (s + 1) % SLIDE_TITLES.length)}
            aria-label="Next slide"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white hover:bg-white/20"
          >
            <CaretRight size={16} weight="bold" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit TV mode"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white px-4 font-mono text-xs font-bold text-[#1F1D1A] hover:bg-[#FAF7F2]"
          >
            <X size={14} weight="bold" />
            <span>Exit Stage</span>
          </button>
        </div>
      </div>

      {/* Center Stage Content */}
      <div className="mx-auto my-8 w-full max-w-6xl flex-1 flex items-center">
        {slide === 0 && leader ? (
          <div className="grid w-full grid-cols-1 items-center gap-8 rounded-3xl border border-white/20 bg-white/10 p-8 backdrop-blur-md lg:grid-cols-12 sm:p-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#E55B3C] px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-wider text-white">
                <Crown size={15} weight="fill" />
                <span>#1 Ranger of the Month</span>
              </span>
              <h2 className="mt-5 font-[family-name:var(--font-display)] text-5xl font-bold tracking-tight sm:text-7xl">
                {leader.name}
              </h2>
              <p className="mt-3 text-xl text-[#FBC59F]">
                {leader.wing}
                {leader.batch ? ` · Batch ${leader.batch}` : ""}
              </p>
              <p className="mt-4 font-mono text-sm text-white/75">
                {cheers[leader.id] ? `${cheers[leader.id]} club cheers · ` : ""}
                Updated {formatRelativeTime(leader.updatedAt)}
              </p>
            </div>
            <div className="flex flex-col items-center justify-center rounded-3xl border border-white/20 bg-[#121024]/70 p-8 text-center lg:col-span-5">
              <span className="inline-flex h-24 w-24 items-center justify-center rounded-full bg-[#E55B3C] font-[family-name:var(--font-display)] text-3xl font-bold text-white shadow-xl">
                {getInitials(leader.name)}
              </span>
              <p className="mt-6 font-mono text-xs uppercase tracking-widest text-white/60">
                Current Total
              </p>
              <p className="mt-1 font-mono text-6xl font-bold tabular-nums text-[#FBC59F]">
                {leader.points}
              </p>
              <p className="font-mono text-sm text-white/70">points</p>
            </div>
          </div>
        ) : null}

        {slide === 1 ? (
          <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-3">
            {topThree.map((r) => (
              <div
                key={r.id}
                className={`rounded-3xl border p-8 backdrop-blur-md ${
                  r.rank === 1
                    ? "border-[#FBC59F]/60 bg-white/15"
                    : "border-white/20 bg-white/10"
                }`}
              >
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 font-mono text-xs font-bold ${
                    r.rank === 1
                      ? "bg-[#E55B3C] text-white"
                      : "bg-white/15 text-white"
                  }`}
                >
                  {r.rank === 1 ? <Crown size={14} weight="fill" /> : null}
                  <span>Rank #{r.rank}</span>
                </span>
                <div className="mt-6 flex items-center gap-4">
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-white/15 font-[family-name:var(--font-display)] text-lg font-bold">
                    {getInitials(r.name)}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate font-[family-name:var(--font-display)] text-2xl font-bold">
                      {r.name}
                    </h3>
                    <p className="text-sm text-[#FBC59F]">{r.wing}</p>
                  </div>
                </div>
                <p className="mt-8 font-mono text-5xl font-bold tabular-nums">
                  {r.points}{" "}
                  <span className="text-base font-normal text-white/70">pts</span>
                </p>
              </div>
            ))}
          </div>
        ) : null}

        {slide === 2 ? (
          <div className="w-full rounded-3xl border border-white/20 bg-white/10 p-8 backdrop-blur-md">
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold">
              Inter-Wing Championship Standings
            </h2>
            <div className="mt-6 space-y-4">
              {wingStandings.map((w, idx) => (
                <div key={w.wing} className="space-y-1.5">
                  <div className="flex items-center justify-between text-base font-bold">
                    <span>
                      #{idx + 1} {w.wing}
                    </span>
                    <span className="font-mono text-[#FBC59F]">{w.pts} pts</span>
                  </div>
                  <div className="h-3.5 w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#E55B3C] to-[#FBC59F]"
                      style={{
                        width: `${Math.max(w.pts > 0 ? 6 : 0, Math.round((w.pts / maxWingPts) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {slide === 3 ? (
          <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-3xl border border-white/20 bg-white/10 p-7 backdrop-blur-md lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-mono text-xs font-bold text-[#FBC59F]">
                <Medal size={14} weight="fill" />
                <span>Buira #1</span>
              </span>
              {topBuira ? (
                <>
                  <h3 className="mt-4 font-[family-name:var(--font-display)] text-3xl font-bold">
                    {topBuira.name}
                  </h3>
                  <p className="mt-1 text-sm text-[#FBC59F]">
                    {topBuira.wing} · {topBuira.points} pts
                  </p>
                  <p className="mt-4 rounded-2xl bg-black/25 p-4 text-sm leading-relaxed text-white/90">
                    {topBuira.note}
                  </p>
                </>
              ) : (
                <p className="mt-4 text-white/75">No Buira entries yet.</p>
              )}
            </div>
            <div className="rounded-3xl border border-white/20 bg-white/10 p-7 backdrop-blur-md lg:col-span-7">
              <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold">
                Latest Club Point Drops
              </h3>
              <div className="mt-4 space-y-2.5">
                {logs.slice(0, 5).map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-black/25 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold">{l.rangerName}</p>
                      <p className="truncate text-xs text-white/75">{l.reason}</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 font-mono text-xs font-bold text-emerald-300">
                      <Lightning size={12} weight="fill" />
                      {l.delta > 0 ? `+${l.delta}` : l.delta}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Bottom Slide Dots */}
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between">
        <div className="flex items-center gap-2">
          {SLIDE_TITLES.map((title, idx) => (
            <button
              key={title}
              type="button"
              onClick={() => setSlide(idx)}
              className={`h-2 rounded-full transition-all ${
                idx === slide ? "w-8 bg-[#FBC59F]" : "w-2 bg-white/30"
              }`}
              aria-label={`Go to ${title}`}
            />
          ))}
        </div>
        <p className="font-mono text-xs text-white/60">
          Space: Pause · ← →: Switch · Esc: Exit
        </p>
      </div>
    </div>
  );
}
