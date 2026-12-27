"use client";

import { useMemo, useState } from "react";
import { Check, Crown, Flame, Medal, Sparkle } from "@phosphor-icons/react";
import type { BuiraEntry, Ranger } from "@/lib/types";

interface CrowdPredictionsSectionProps {
  rangers: Array<Ranger & { rank: number }>;
  buiras: Array<BuiraEntry & { rank: number }>;
  predictions: Record<string, number>;
  onVote: (id: string) => Promise<void> | void;
}

export function CrowdPredictionsSection({
  rangers,
  buiras,
  predictions,
  onVote,
}: CrowdPredictionsSectionProps) {
  const [recentVoteId, setRecentVoteId] = useState<string | null>(null);

  const topRangers = useMemo(() => rangers.slice(0, 4), [rangers]);
  const topBuiras = useMemo(() => buiras.slice(0, 4), [buiras]);

  const totalRangerVotes = useMemo(
    () => topRangers.reduce((sum, r) => sum + (predictions[r.id] ?? 0), 0),
    [topRangers, predictions]
  );

  const totalBuiraVotes = useMemo(
    () => topBuiras.reduce((sum, b) => sum + (predictions[b.id] ?? 0), 0),
    [topBuiras, predictions]
  );

  if (topRangers.length === 0 && topBuiras.length === 0) return null;

  async function handleCast(id: string) {
    setRecentVoteId(id);
    await onVote(id);
    setTimeout(() => {
      setRecentVoteId((cur) => (cur === id ? null : cur));
    }, 1100);
  }

  return (
    <section id="crowd-arena" className="mx-auto max-w-6xl px-4 pb-4 sm:px-6 sm:pb-6">
      <div className="passion-card-shadow rounded-3xl border border-[#EAE3D8] bg-white p-4 dark:border-white/10 dark:bg-[#1E1B2C] sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEBE4] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#C94426] dark:bg-[#E55B3C]/20 dark:text-[#F7967D]">
              <Flame size={13} weight="fill" />
              <span>Live Crowd Odds</span>
            </span>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-3xl">
              Who Takes the Crown?
            </h2>
            <p className="mt-1 text-sm text-[#615A52] dark:text-[#B8B0C4]">
              Back your favorite Ranger or Buira for this cycle. Live community votes sync across Pixels Club.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE3D8] bg-[#FAF7F2] px-3 py-1 font-mono text-xs font-semibold text-[#4A453E] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4]">
            <Sparkle size={13} weight="fill" className="text-[#E55B3C]" />
            <span>{totalRangerVotes + totalBuiraVotes} Crowd Picks Cast</span>
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Ranger Crowd Poll */}
          {topRangers.length > 0 ? (
            <div className="rounded-2xl border border-[#EAE3D8] bg-[#FAF7F2] p-4 dark:border-white/10 dark:bg-[#151221]">
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#C94426] dark:text-[#F7967D]">
                  <Crown size={14} weight="fill" />
                  <span>Ranger of the Month Odds</span>
                </span>
                <span className="font-mono text-[11px] text-[#7C756B]">
                  {totalRangerVotes} votes
                </span>
              </div>

              <div className="space-y-2.5">
                {topRangers.map((ranger) => {
                  const votes = predictions[ranger.id] ?? 0;
                  const pct =
                    totalRangerVotes > 0
                      ? Math.round((votes / totalRangerVotes) * 100)
                      : 0;
                  const justVoted = recentVoteId === ranger.id;

                  return (
                    <div
                      key={ranger.id}
                      className="rounded-xl border border-[#E6DFD3] bg-white p-3 dark:border-white/10 dark:bg-[#1E1B2C]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                            #{ranger.rank} {ranger.name}
                          </p>
                          <p className="font-mono text-[11px] text-[#7C756B] dark:text-[#9890A6]">
                            {votes} {votes === 1 ? "pick" : "picks"} ({pct}% odds)
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCast(ranger.id)}
                          className={`inline-flex h-10 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3.5 font-mono text-xs font-bold transition-transform active:scale-[0.95] sm:h-9 ${
                            justVoted
                              ? "bg-[#1D7A46] text-white"
                              : "bg-[#1F1D1A] text-white hover:bg-[#E55B3C] dark:bg-[#E55B3C] dark:hover:bg-[#F27A5E]"
                          }`}
                        >
                          {justVoted ? (
                            <>
                              <Check size={12} weight="bold" />
                              <span>Backed!</span>
                            </>
                          ) : (
                            <span>Predict #1</span>
                          )}
                        </button>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#EFE9DF] dark:bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#E55B3C] to-[#F59E0B] transition-all duration-300"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Buira Crowd Poll */}
          {topBuiras.length > 0 ? (
            <div className="rounded-2xl border border-[#EAE3D8] bg-[#FAF7F2] p-4 dark:border-white/10 dark:bg-[#151221]">
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#4B3FA3] dark:text-[#C9C2FF]">
                  <Medal size={14} weight="fill" />
                  <span>Buira of the Month Odds</span>
                </span>
                <span className="font-mono text-[11px] text-[#7C756B]">
                  {totalBuiraVotes} votes
                </span>
              </div>

              <div className="space-y-2.5">
                {topBuiras.map((buira) => {
                  const votes = predictions[buira.id] ?? 0;
                  const pct =
                    totalBuiraVotes > 0
                      ? Math.round((votes / totalBuiraVotes) * 100)
                      : 0;
                  const justVoted = recentVoteId === buira.id;

                  return (
                    <div
                      key={buira.id}
                      className="rounded-xl border border-[#E6DFD3] bg-white p-3 dark:border-white/10 dark:bg-[#1E1B2C]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                            #{buira.rank} {buira.name}
                          </p>
                          <p className="font-mono text-[11px] text-[#7C756B] dark:text-[#9890A6]">
                            {votes} {votes === 1 ? "pick" : "picks"} ({pct}% odds)
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCast(buira.id)}
                          className={`inline-flex h-10 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3.5 font-mono text-xs font-bold transition-transform active:scale-[0.95] sm:h-9 ${
                            justVoted
                              ? "bg-[#1D7A46] text-white"
                              : "bg-[#4B3FA3] text-white hover:bg-[#5E50C2]"
                          }`}
                        >
                          {justVoted ? (
                            <>
                              <Check size={12} weight="bold" />
                              <span>Backed!</span>
                            </>
                          ) : (
                            <span>Vote Buira</span>
                          )}
                        </button>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#EFE9DF] dark:bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#4B3FA3] to-[#EC4899] transition-all duration-300"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
