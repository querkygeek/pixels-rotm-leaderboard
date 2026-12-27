"use client";

import { useMemo, useState } from "react";
import {
  ArrowsClockwise,
  Check,
  Copy,
  Crown,
  Lightning,
  Sword,
  Trophy,
  X,
} from "@phosphor-icons/react";
import type { BuiraEntry, Ranger } from "@/lib/types";

interface SeedMember {
  id: string;
  name: string;
  wing: string;
  points: number;
  kind: "Ranger" | "Buira";
  seed: number;
}

export function KnockoutBracketModal({
  open,
  onClose,
  rangers,
  buiras,
  cheers,
  predictions,
  onCelebrate,
}: {
  open: boolean;
  onClose: () => void;
  rangers: Ranger[];
  buiras: BuiraEntry[];
  cheers: Record<string, number>;
  predictions: Record<string, number>;
  onCelebrate: () => void;
}) {
  const seeds = useMemo<SeedMember[]>(() => {
    const combined = [
      ...rangers.map((r) => ({
        id: r.id,
        name: r.name,
        wing: r.wing,
        points: r.points,
        kind: "Ranger" as const,
      })),
      ...buiras.map((b) => ({
        id: b.id,
        name: b.name,
        wing: b.wing,
        points: b.points,
        kind: "Buira" as const,
      })),
    ]
      .sort((a, b) => b.points - a.points)
      .slice(0, 8);

    return combined.map((m, idx) => ({ ...m, seed: idx + 1 }));
  }, [rangers, buiras]);

  // Bracket matchup pairings for 8 seeds (or 4 if fewer than 6)
  const useEight = seeds.length >= 6;
  const qfPairs = useMemo<Array<[SeedMember | null, SeedMember | null]>>(() => {
    if (!useEight) return [];
    const pick = (i: number) => seeds[i] ?? null;
    return [
      [pick(0), pick(7)],
      [pick(3), pick(4)],
      [pick(1), pick(6)],
      [pick(2), pick(5)],
    ];
  }, [seeds, useEight]);

  const [qfWinners, setQfWinners] = useState<Array<SeedMember | null>>([
    null,
    null,
    null,
    null,
  ]);
  const [sfWinners, setSfWinners] = useState<Array<SeedMember | null>>([
    null,
    null,
  ]);
  const [champion, setChampion] = useState<SeedMember | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const sfPairs: Array<[SeedMember | null, SeedMember | null]> = useEight
    ? [
        [qfWinners[0], qfWinners[1]],
        [qfWinners[2], qfWinners[3]],
      ]
    : [
        [seeds[0] ?? null, seeds[3] ?? null],
        [seeds[1] ?? null, seeds[2] ?? null],
      ];

  function scorePower(m: SeedMember): number {
    return (
      Math.max(10, m.points) +
      (cheers[m.id] ?? 0) * 3 +
      (predictions[m.id] ?? 0) * 4
    );
  }

  function pickWinnerWeighted(
    a: SeedMember | null,
    b: SeedMember | null
  ): SeedMember | null {
    if (!a) return b;
    if (!b) return a;
    const pA = scorePower(a);
    const pB = scorePower(b);
    return Math.random() * (pA + pB) < pA ? a : b;
  }

  function handleSelectQf(matchIdx: number, contender: SeedMember | null) {
    if (!contender) return;
    setQfWinners((prev) => {
      const next = [...prev];
      next[matchIdx] = contender;
      return next;
    });
    setSfWinners((prev) => {
      const next = [...prev];
      next[Math.floor(matchIdx / 2)] = null;
      return next;
    });
    setChampion(null);
  }

  function handleSelectSf(matchIdx: number, contender: SeedMember | null) {
    if (!contender) return;
    setSfWinners((prev) => {
      const next = [...prev];
      next[matchIdx] = contender;
      return next;
    });
    setChampion(null);
  }

  function handleCrown(contender: SeedMember | null) {
    if (!contender) return;
    setChampion(contender);
    onCelebrate();
  }

  function handleAutoSim() {
    if (seeds.length < 2) return;
    const nextQf = useEight
      ? qfPairs.map(([a, b]) => pickWinnerWeighted(a, b))
      : [null, null, null, null];
    const nextSfPairs: Array<[SeedMember | null, SeedMember | null]> = useEight
      ? [
          [nextQf[0], nextQf[1]],
          [nextQf[2], nextQf[3]],
        ]
      : [
          [seeds[0] ?? null, seeds[3] ?? null],
          [seeds[1] ?? null, seeds[2] ?? null],
        ];
    const nextSf = nextSfPairs.map(([a, b]) => pickWinnerWeighted(a, b));
    const champ = pickWinnerWeighted(nextSf[0], nextSf[1]);
    setQfWinners(nextQf);
    setSfWinners(nextSf);
    setChampion(champ);
    if (champ) onCelebrate();
  }

  function handleReset() {
    setQfWinners([null, null, null, null]);
    setSfWinners([null, null]);
    setChampion(null);
  }

  async function handleCopyChampion() {
    if (!champion) return;
    const text = `🏆 Pixels Knockout Champion Pick: #${champion.seed} ${champion.name} (${champion.wing}, ${champion.points} pts)! Build yours at ${window.location.origin}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy champion prediction:", text);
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
        aria-label="Pixels Knockout Bracket"
        className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#EAE3D8] bg-[#FDFBF7] shadow-2xl dark:border-white/15 dark:bg-[#1A1727]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE3D8] bg-white px-4 py-3.5 dark:border-white/10 dark:bg-[#151221] sm:px-5 sm:py-4">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFEAFD] text-[#4B3FA3] dark:bg-[#2D274A] dark:text-[#C9C2FF]">
              <Sword size={18} weight="bold" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate font-[family-name:var(--font-display)] text-base font-bold text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-lg">
                Pixels Knockout Bracket ({useEight ? "Top 8" : "Top 4"})
              </h3>
              <p className="truncate font-mono text-[11px] text-[#7C756B] dark:text-[#9890A6]">
                Click contenders or simulate weighted odds
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleAutoSim}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#E55B3C] px-3.5 font-mono text-xs font-bold text-white"
            >
              <Lightning size={13} weight="fill" />
              <span>Sim Bracket</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset Bracket"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E4DDD2] bg-[#FAF7F2] text-[#615A52] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4]"
            >
              <ArrowsClockwise size={14} weight="bold" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Bracket"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E4DDD2] bg-[#FAF7F2] text-[#615A52] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4]"
            >
              <X size={15} weight="bold" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-5 space-y-5">
          {champion ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F4C4AD] bg-gradient-to-r from-[#FFF1E8] via-white to-[#EFEAFD] p-4 dark:border-[#E55B3C]/40 dark:from-[#2C2029] dark:via-[#1E1B2C] dark:to-[#242138]">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E55B3C] text-white">
                  <Crown size={20} weight="fill" />
                </span>
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#C94426] dark:text-[#F7967D]">
                    Tournament Champion
                  </p>
                  <p className="font-[family-name:var(--font-display)] text-xl font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                    #{champion.seed} {champion.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyChampion()}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1F1D1A] px-4 font-mono text-xs font-bold text-white dark:bg-[#E55B3C]"
              >
                {copied ? <Check size={13} weight="bold" /> : <Copy size={13} weight="bold" />}
                <span>{copied ? "Copied!" : "Share Winner"}</span>
              </button>
            </div>
          ) : null}

          <div
            className={`grid grid-cols-1 gap-4 ${
              useEight ? "md:grid-cols-3" : "md:grid-cols-2"
            }`}
          >
            {/* Quarterfinals */}
            {useEight ? (
              <div className="space-y-3">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#7C756B]">
                  Quarterfinals
                </p>
                {qfPairs.map(([a, b], idx) => (
                  <MatchCard
                    key={`qf-${idx}`}
                    a={a}
                    b={b}
                    selectedId={qfWinners[idx]?.id ?? null}
                    onSelect={(m) => handleSelectQf(idx, m)}
                  />
                ))}
              </div>
            ) : null}

            {/* Semifinals */}
            <div className="space-y-3">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#7C756B]">
                Semifinals
              </p>
              {sfPairs.map(([a, b], idx) => (
                <MatchCard
                  key={`sf-${idx}`}
                  a={a}
                  b={b}
                  selectedId={sfWinners[idx]?.id ?? null}
                  onSelect={(m) => handleSelectSf(idx, m)}
                />
              ))}
            </div>

            {/* Grand Final */}
            <div className="space-y-3">
              <p className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#E55B3C]">
                <Trophy size={13} weight="fill" />
                <span>Grand Final</span>
              </p>
              <MatchCard
                a={sfWinners[0]}
                b={sfWinners[1]}
                selectedId={champion?.id ?? null}
                onSelect={handleCrown}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MatchCard({
  a,
  b,
  selectedId,
  onSelect,
}: {
  a: SeedMember | null;
  b: SeedMember | null;
  selectedId: string | null;
  onSelect: (m: SeedMember | null) => void;
}) {
  return (
    <div className="space-y-1.5 rounded-2xl border border-[#EAE3D8] bg-white p-2.5 dark:border-white/10 dark:bg-[#151221]">
      {[a, b].map((slot, i) => {
        if (!slot) {
          return (
            <div
              key={i}
              className="rounded-xl border border-dashed border-[#E4DDD2] px-3 py-2 font-mono text-[11px] text-[#9890A6] dark:border-white/10"
            >
              Awaiting Winner
            </div>
          );
        }
        const active = selectedId === slot.id;
        return (
          <button
            key={slot.id}
            type="button"
            onClick={() => onSelect(slot)}
            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
              active
                ? "border-[#E55B3C] bg-[#FFEBE4] font-bold text-[#1F1D1A] dark:bg-[#E55B3C]/25 dark:text-white"
                : "border-[#EFE9DF] bg-[#FAF7F2] font-semibold text-[#1F1D1A] hover:border-[#E55B3C]/50 dark:border-white/10 dark:bg-[#1E1B2C] dark:text-[#F8F5EF]"
            }`}
          >
            <span className="truncate">
              #{slot.seed} {slot.name}
            </span>
            <span className="shrink-0 font-mono text-[11px] text-[#E55B3C] dark:text-[#F27A5E]">
              {slot.points}
            </span>
          </button>
        );
      })}
    </div>
  );
}
