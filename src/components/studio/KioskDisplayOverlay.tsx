"use client";

import { useEffect, useState } from "react";
import {
  Crown,
  Medal,
  Pause,
  Play,
  Trophy,
  X,
} from "@phosphor-icons/react";
import { getInitials } from "@/lib/format";
import type { LeaderboardSnapshot } from "@/lib/types";

export function KioskDisplayOverlay({
  open,
  snapshot,
  onClose,
}: {
  open: boolean;
  snapshot: LeaderboardSnapshot;
  onClose: () => void;
}) {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!open || paused) return;
    const id = setInterval(() => {
      setSlide((s) => (s + 1) % 3);
    }, 7000);
    return () => clearInterval(id);
  }, [open, paused]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const topRanger = snapshot.rangers[0];
  const topBuira = (snapshot.buiras ?? [])[0];

  return (
    <div className="passion-hero-bg fixed inset-0 z-[65] flex flex-col justify-between p-6 text-white sm:p-12">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/pixels-mark-white.png"
            alt="Pixels Club"
            className="h-9 w-9 object-contain"
          />
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#FBC59F]">
              Pixels Club - NIT Agartala
            </p>
            <p className="font-mono text-xs text-white/75">
              TV Kiosk Mode - {snapshot.config.cycleTitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/20"
          >
            {paused ? <Play size={15} weight="fill" /> : <Pause size={15} weight="fill" />}
            <span>{paused ? "Resume" : "Pause"}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-xs font-bold text-[#1F1D1A] hover:bg-[#FDFBF7]"
          >
            <X size={15} weight="bold" />
            <span>Exit Kiosk</span>
          </button>
        </div>
      </div>

      <div className="mx-auto my-auto w-full max-w-4xl">
        {slide === 0 ? (
          <div className="rounded-3xl border border-white/20 bg-white/95 p-8 text-[#1F1D1A] shadow-2xl sm:p-12">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#E55B3C] px-4 py-1.5 font-mono text-xs font-bold text-white">
              <Crown size={15} weight="fill" />
              <span>RANGER OF THE MONTH #1</span>
            </span>
            {topRanger ? (
              <div className="mt-6 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
                <div className="flex items-center gap-5">
                  <span className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-[#FFEBE4] font-[family-name:var(--font-display)] text-2xl font-bold text-[#C94426]">
                    {getInitials(topRanger.name)}
                  </span>
                  <div>
                    <h2 className="font-[family-name:var(--font-display)] text-4xl font-bold sm:text-5xl">
                      {topRanger.name}
                    </h2>
                    <p className="mt-1 text-lg text-[#615A52]">
                      {topRanger.wing}
                      {topRanger.batch ? ` - Batch ${topRanger.batch}` : ""}
                    </p>
                  </div>
                </div>
                <p className="font-mono text-5xl font-bold tabular-nums text-[#E55B3C] sm:text-6xl">
                  {topRanger.points}
                  <span className="ml-2 text-lg text-[#7C756B]">pts</span>
                </p>
              </div>
            ) : (
              <p className="mt-6 text-xl text-[#615A52]">
                No Rangers added yet.
              </p>
            )}
          </div>
        ) : slide === 1 ? (
          <div className="rounded-3xl border border-white/20 bg-white/95 p-8 text-[#1F1D1A] shadow-2xl sm:p-10">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#1F1D1A] px-4 py-1.5 font-mono text-xs font-bold text-white">
              <Trophy size={15} weight="fill" className="text-[#FBC59F]" />
              <span>TOP 5 RANGER STANDINGS</span>
            </span>
            <div className="mt-5 space-y-3">
              {snapshot.rangers.slice(0, 5).map((r, i) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-2xl border border-[#EAE3D8] bg-[#FDFBF7] px-5 py-3.5"
                >
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-lg font-bold text-[#E55B3C]">
                      #{i + 1}
                    </span>
                    <span className="font-[family-name:var(--font-display)] text-xl font-bold">
                      {r.name}
                    </span>
                    <span className="text-sm text-[#615A52]">{r.wing}</span>
                  </div>
                  <span className="font-mono text-2xl font-bold tabular-nums">
                    {r.points} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-white/20 bg-white/95 p-8 text-[#1F1D1A] shadow-2xl sm:p-12">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#4B3FA3] px-4 py-1.5 font-mono text-xs font-bold text-white">
              <Medal size={15} weight="fill" />
              <span>BUIRA OF THE MONTH #1</span>
            </span>
            {topBuira ? (
              <div className="mt-6 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-[family-name:var(--font-display)] text-4xl font-bold sm:text-5xl">
                    {topBuira.name}
                  </h2>
                  <p className="mt-2 text-lg text-[#4A453E]">{topBuira.note}</p>
                </div>
                <p className="font-mono text-5xl font-bold tabular-nums text-[#E55B3C]">
                  {topBuira.points}
                  <span className="ml-2 text-lg text-[#7C756B]">pts</span>
                </p>
              </div>
            ) : (
              <p className="mt-6 text-xl text-[#615A52]">
                No Buira nominees yet.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-2">
        {[0, 1, 2].map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => setSlide(i)}
            aria-label={`Show kiosk slide ${i + 1}`}
            className={`h-2.5 rounded-full transition-all ${
              slide === i ? "w-8 bg-white" : "w-2.5 bg-white/35"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
