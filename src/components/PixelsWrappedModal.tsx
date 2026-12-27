"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CaretLeft,
  CaretRight,
  Crown,
  Fire,
  Lightning,
  Medal,
  Sparkle,
  X,
} from "@phosphor-icons/react";
import type { BuiraEntry, PointLog, Ranger } from "@/lib/types";

interface PixelsWrappedModalProps {
  open: boolean;
  onClose: () => void;
  cycleTitle: string;
  rangers: Array<Ranger & { rank: number }>;
  buiras: Array<BuiraEntry & { rank: number }>;
  logs: PointLog[];
  cheers: Record<string, number>;
}

export function PixelsWrappedModal({
  open,
  onClose,
  cycleTitle,
  rangers,
  buiras,
  logs,
  cheers,
}: PixelsWrappedModalProps) {
  const [step, setStep] = useState(0);

  const stats = useMemo(() => {
    const totalPoints = rangers.reduce((sum, r) => sum + r.points, 0);
    const totalCheers = Object.values(cheers).reduce((sum, c) => sum + c, 0);
    const wingTotals = new Map<string, number>();
    for (const r of rangers) {
      wingTotals.set(r.wing, (wingTotals.get(r.wing) ?? 0) + r.points);
    }
    const topWing = Array.from(wingTotals.entries()).sort((a, b) => b[1] - a[1])[0];
    const biggestDrop = [...logs].sort((a, b) => b.delta - a.delta)[0] ?? null;

    return {
      totalPoints,
      totalCheers,
      topWing: topWing ? { name: topWing[0], pts: topWing[1] } : null,
      biggestDrop,
      crownHolder: rangers[0] ?? null,
      topBuira: buiras[0] ?? null,
    };
  }, [rangers, buiras, logs, cheers]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setStep((s) => Math.min(3, s + 1));
      if (e.key === "ArrowLeft") setStep((s) => Math.max(0, s - 1));
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Pixels Wrapped Story Deck"
    >
      <div
        className="passion-hero-bg relative flex h-[540px] w-full max-w-md flex-col justify-between overflow-hidden rounded-3xl border border-white/20 p-6 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Progress Bars */}
        <div>
          <div className="grid grid-cols-4 gap-1.5">
            {[0, 1, 2, 3].map((idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setStep(idx)}
                aria-label={`Slide ${idx + 1}`}
                className="h-1.5 overflow-hidden rounded-full bg-white/25"
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    idx <= step ? "w-full bg-[#FBC59F]" : "w-0"
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#FBC59F]">
              <Sparkle size={13} weight="fill" />
              <span>Pixels Wrapped · {cycleTitle}</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Pixels Wrapped"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <X size={14} weight="bold" />
            </button>
          </div>
        </div>

        {/* Story Slide Content */}
        <div className="my-auto py-4">
          {step === 0 ? (
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-white/70">
                Chapter 01 · Club Velocity
              </p>
              <h3 className="mt-2 font-[family-name:var(--font-display)] text-4xl font-bold leading-tight">
                {stats.totalPoints} total points earned.
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#E7E1F2]">
                Across {rangers.length} active Rangers and {logs.length} logged
                contributions, with {stats.totalCheers} live club cheers fired.
              </p>
            </div>
          ) : null}

          {step === 1 ? (
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E55B3C] px-3 py-1 font-mono text-xs font-bold">
                <Crown size={14} weight="fill" />
                <span>Chapter 02 · Crown Holder</span>
              </span>
              {stats.crownHolder ? (
                <>
                  <h3 className="mt-4 font-[family-name:var(--font-display)] text-4xl font-bold">
                    {stats.crownHolder.name}
                  </h3>
                  <p className="mt-2 text-lg text-[#FBC59F]">
                    {stats.crownHolder.wing} · {stats.crownHolder.points} pts
                  </p>
                  <p className="mt-3 text-sm text-[#E7E1F2]">
                    Holding #1 in the {cycleTitle} race with{" "}
                    {cheers[stats.crownHolder.id] ?? 0} community cheers.
                  </p>
                </>
              ) : (
                <p className="mt-4 text-white/75">No Rangers ranked yet.</p>
              )}
            </div>
          ) : null}

          {step === 2 ? (
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-mono text-xs font-bold text-[#FBC59F]">
                <Fire size={14} weight="fill" />
                <span>Chapter 03 · Dominating Wing</span>
              </span>
              {stats.topWing ? (
                <>
                  <h3 className="mt-4 font-[family-name:var(--font-display)] text-4xl font-bold">
                    {stats.topWing.name}
                  </h3>
                  <p className="mt-2 font-mono text-2xl font-bold text-[#FBC59F]">
                    {stats.topWing.pts} combined wing pts
                  </p>
                  <p className="mt-3 text-sm text-[#E7E1F2]">
                    Leading the Inter-Wing Championship across Pixels Club, NIT
                    Agartala.
                  </p>
                </>
              ) : (
                <p className="mt-4 text-white/75">No wing points logged yet.</p>
              )}
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-mono text-xs font-bold text-[#FBC59F]">
                <Medal size={14} weight="fill" />
                <span>Chapter 04 · Legends &amp; Big Drops</span>
              </span>
              {stats.topBuira ? (
                <div className="rounded-2xl border border-white/20 bg-white/10 p-4">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-white/70">
                    Leading Buira
                  </p>
                  <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold">
                    {stats.topBuira.name} ({stats.topBuira.points} pts)
                  </p>
                  <p className="mt-1 text-xs text-[#E7E1F2]">
                    {stats.topBuira.note}
                  </p>
                </div>
              ) : null}
              {stats.biggestDrop ? (
                <div className="rounded-2xl border border-white/20 bg-black/25 p-4">
                  <p className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-emerald-300">
                    <Lightning size={12} weight="fill" />
                    <span>Biggest Single Award (+{stats.biggestDrop.delta} pts)</span>
                  </p>
                  <p className="mt-1 text-sm font-bold">
                    {stats.biggestDrop.rangerName}
                  </p>
                  <p className="text-xs text-white/80">
                    {stats.biggestDrop.reason}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Bottom Navigation */}
        <div className="flex items-center justify-between border-t border-white/15 pt-4">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-semibold disabled:opacity-35"
          >
            <CaretLeft size={14} weight="bold" />
            <span>Back</span>
          </button>
          <span className="font-mono text-xs text-white/70">
            {step + 1} / 4
          </span>
          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(3, s + 1))}
              className="inline-flex h-9 items-center gap-1 rounded-xl bg-white px-3.5 text-xs font-bold text-[#1F1D1A]"
            >
              <span>Next</span>
              <CaretRight size={14} weight="bold" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center rounded-xl bg-[#E55B3C] px-4 text-xs font-bold text-white"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
