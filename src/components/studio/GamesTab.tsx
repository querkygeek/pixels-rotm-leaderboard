"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  DownloadSimple,
  GameController,
  PaintBrush,
  Sparkle,
  Trophy,
} from "@phosphor-icons/react";
import {
  BUIRA_COMPLIMENTS,
  CLUB_NICKNAMES,
  PHOTO_CHALLENGES,
  playShutterSound,
  playSuccessChime,
} from "@/lib/studio-utils";
import type { LeaderboardSnapshot } from "@/lib/types";

const PIXEL_PALETTE = [
  "#16132B",
  "#E55B3C",
  "#F59E6C",
  "#4B3FA3",
  "#249A58",
  "#FFFFFF",
] as const;

export function GamesTab({
  snapshot,
  soundEnabled,
}: {
  snapshot: LeaderboardSnapshot;
  soundEnabled: boolean;
}) {
  // 1. Higher or Lower Trivia
  const allPlayers = useMemo(() => {
    return [
      ...snapshot.rangers.map((r) => ({ ...r, label: "Ranger" })),
      ...(snapshot.buiras ?? []).map((b) => ({ ...b, label: "Buira" })),
    ];
  }, [snapshot.rangers, snapshot.buiras]);

  const [pairIndices, setPairIndices] = useState<[number, number]>([0, 1]);
  const [mysteryIdx, setMysteryIdx] = useState(0);
  const [mysteryAnswer, setMysteryAnswer] = useState<string | null>(null);
  const [mysteryStreak, setMysteryStreak] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState<number>(() => {
    if (typeof window === "undefined") return 0;
    return Number(localStorage.getItem("pixels-trivia-best") || 0);
  });
  const [triviaFeedback, setTriviaFeedback] = useState<string | null>(null);

  function pickNextPair(len: number) {
    if (len < 2) return;
    const a = Math.floor(Math.random() * len);
    let b = Math.floor(Math.random() * len);
    if (b === a) b = (a + 1) % len;
    setPairIndices([a, b]);
  }

  function handleTriviaGuess(pick: "left" | "right") {
    if (allPlayers.length < 2) return;
    const left = allPlayers[pairIndices[0] % allPlayers.length];
    const right = allPlayers[pairIndices[1] % allPlayers.length];
    const correct =
      pick === "left"
        ? left.points >= right.points
        : right.points >= left.points;
    if (correct) {
      playSuccessChime(soundEnabled);
      const next = streak + 1;
      setStreak(next);
      if (next > bestStreak) {
        setBestStreak(next);
        try {
          localStorage.setItem("pixels-trivia-best", String(next));
        } catch {
          // ignore
        }
      }
      setTriviaFeedback(
        `Correct! ${left.name} (${left.points}) vs ${right.name} (${right.points})`
      );
    } else {
      setStreak(0);
      setTriviaFeedback(
        `Missed! ${left.name} has ${left.points} pts, ${right.name} has ${right.points} pts`
      );
    }
    pickNextPair(allPlayers.length);
  }

  // 2. 1/125s Shutter Reaction Challenge
  const [needlePos, setNeedlePos] = useState(10);
  const [shutterRunning, setShutterRunning] = useState(false);
  const [shutterScore, setShutterScore] = useState<string | null>(null);
  const dirRef = useRef(1);

  useEffect(() => {
    if (!shutterRunning) return;
    let raf = 0;
    let pos = 10;
    function tick() {
      pos += dirRef.current * 2.6;
      if (pos >= 98) {
        pos = 98;
        dirRef.current = -1;
      } else if (pos <= 2) {
        pos = 2;
        dirRef.current = 1;
      }
      setNeedlePos(pos);
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [shutterRunning]);

  function handleShutterSnap() {
    if (!shutterRunning) {
      setShutterRunning(true);
      setShutterScore(null);
      return;
    }
    setShutterRunning(false);
    playShutterSound(soundEnabled);
    const dist = Math.abs(needlePos - 50);
    if (dist <= 4) {
      playSuccessChime(soundEnabled);
      setShutterScore(`Crisp Bullseye! (${dist.toFixed(1)}% offset) - 1/125s Nailed`);
    } else if (dist <= 14) {
      setShutterScore(`Sharp Focus (${dist.toFixed(1)}% offset)`);
    } else {
      setShutterScore(`Motion Blur (${dist.toFixed(1)}% off center) - Try again`);
    }
  }

  // 3. 16x16 Pixel Mosaic Doodle Pad
  const [gridColors, setGridColors] = useState<string[]>(() =>
    Array(256).fill("#FFFFFF")
  );
  const [brushColor, setBrushColor] = useState<string>(PIXEL_PALETTE[1]);

  function paintCell(idx: number) {
    setGridColors((prev) => {
      const next = [...prev];
      next[idx] = brushColor;
      return next;
    });
  }

  function exportPixelArtPng() {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    gridColors.forEach((col, i) => {
      const x = (i % 16) * 32;
      const y = Math.floor(i / 16) * 32;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 32, 32);
    });
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "pixels-club-doodle.png";
    a.click();
  }

  // 4. Creative Generators
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [nicknameIdx, setNicknameIdx] = useState(0);
  const [roastIdx, setRoastIdx] = useState(0);

  const playerA =
    allPlayers.length >= 2
      ? allPlayers[pairIndices[0] % allPlayers.length]
      : null;
  const playerB =
    allPlayers.length >= 2
      ? allPlayers[pairIndices[1] % allPlayers.length]
      : null;

  return (
    <div className="space-y-6">
      {/* 1. Higher or Lower Club Trivia */}
      <div className="rounded-2xl border border-[#EAE3D8] bg-white p-5 dark:border-white/10 dark:bg-[#151221]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GameController size={18} weight="bold" className="text-[#E55B3C]" />
            <h4 className="font-[family-name:var(--font-display)] text-base font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
              Higher or Lower: Pixels Trivia
            </h4>
          </div>
          <span className="font-mono text-xs font-semibold text-[#1D7A46] dark:text-emerald-300">
            Streak: {streak} (Best: {bestStreak})
          </span>
        </div>

        {playerA && playerB ? (
          <>
            <p className="mt-1.5 text-xs text-[#615A52] dark:text-[#B8B0C4]">
              Who currently holds more points on the live leaderboard?
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleTriviaGuess("left")}
                className="rounded-2xl border border-[#EAE3D8] bg-[#FAF7F2] p-4 text-left transition-transform hover:border-[#E55B3C] active:scale-[0.98] dark:border-white/10 dark:bg-[#1E1B2C]"
              >
                <span className="font-mono text-[10px] uppercase text-[#7C756B]">
                  {playerA.label} - {playerA.wing}
                </span>
                <p className="mt-1 font-[family-name:var(--font-display)] text-lg font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                  {playerA.name}
                </p>
              </button>
              <button
                type="button"
                onClick={() => handleTriviaGuess("right")}
                className="rounded-2xl border border-[#EAE3D8] bg-[#FAF7F2] p-4 text-left transition-transform hover:border-[#4B3FA3] active:scale-[0.98] dark:border-white/10 dark:bg-[#1E1B2C]"
              >
                <span className="font-mono text-[10px] uppercase text-[#7C756B]">
                  {playerB.label} - {playerB.wing}
                </span>
                <p className="mt-1 font-[family-name:var(--font-display)] text-lg font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                  {playerB.name}
                </p>
              </button>
            </div>
            {triviaFeedback ? (
              <p className="mt-3 font-mono text-xs text-[#4A453E] dark:text-[#D4CEC4]">
                {triviaFeedback}
              </p>
            ) : null}
          </>
        ) : (
          <p className="mt-2 text-xs text-[#7C756B]">
            Add at least 2 members to play Higher or Lower.
          </p>
        )}
      </div>

      {/* 2. 1/125s Shutter Reaction Challenge */}
      <div className="rounded-2xl border border-[#EAE3D8] bg-white p-5 dark:border-white/10 dark:bg-[#151221]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Camera size={17} weight="bold" className="text-[#E55B3C]" />
            <h4 className="font-[family-name:var(--font-display)] text-base font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
              1/125s Shutter Timing Challenge
            </h4>
          </div>
          <button
            type="button"
            onClick={handleShutterSnap}
            className="h-8 rounded-full bg-[#1F1D1A] px-4 text-xs font-semibold text-white active:scale-[0.97] dark:bg-[#E55B3C]"
          >
            {shutterRunning ? "Snap Shutter!" : "Start Meter"}
          </button>
        </div>
        <div className="relative mt-4 h-7 overflow-hidden rounded-full border border-[#E4DDD2] bg-[#FAF7F2] dark:border-white/10 dark:bg-[#1E1B2C]">
          <div className="absolute left-[45%] top-0 h-full w-[10%] bg-[#249A58]/25" />
          <div
            style={{ left: `${needlePos}%` }}
            className="absolute top-0 h-full w-1.5 -translate-x-1/2 bg-[#E55B3C]"
          />
        </div>
        {shutterScore ? (
          <p className="mt-2.5 font-mono text-xs font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
            {shutterScore}
          </p>
        ) : (
          <p className="mt-2 text-xs text-[#7C756B]">
            Press Start Meter and snap inside the green sweet spot.
          </p>
        )}
      </div>

      {/* 3. 16x16 Pixel Mosaic Doodle Pad */}
      <div className="rounded-2xl border border-[#EAE3D8] bg-white p-5 dark:border-white/10 dark:bg-[#151221]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PaintBrush size={17} weight="bold" className="text-[#E55B3C]" />
            <h4 className="font-[family-name:var(--font-display)] text-base font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
              16x16 Pixel Mosaic Studio
            </h4>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setGridColors(Array(256).fill("#FFFFFF"))}
              className="h-7 rounded-full border border-[#E4DDD2] px-3 text-xs font-semibold text-[#4A453E] dark:border-white/10 dark:text-[#D4CEC4]"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={exportPixelArtPng}
              className="inline-flex h-7 items-center gap-1 rounded-full bg-[#1F1D1A] px-3 text-xs font-semibold text-white dark:bg-[#E55B3C]"
            >
              <DownloadSimple size={12} weight="bold" />
              <span>Export PNG</span>
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {PIXEL_PALETTE.map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => setBrushColor(col)}
              aria-label={`Select color ${col}`}
              style={{ backgroundColor: col }}
              className={`h-6 w-6 rounded-full border ${
                brushColor === col
                  ? "scale-110 ring-2 ring-[#E55B3C]"
                  : "border-[#CFC5B6]"
              }`}
            />
          ))}
        </div>

        <div
          style={{ gridTemplateColumns: "repeat(16, minmax(0, 1fr))" }}
          className="mx-auto mt-4 grid w-full max-w-[288px] gap-px rounded-xl border border-[#E4DDD2] bg-[#E4DDD2] p-1 dark:border-white/10 dark:bg-white/10"
        >
          {gridColors.map((col, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => paintCell(idx)}
              aria-label={`Pixel ${idx + 1}`}
              style={{ backgroundColor: col }}
              className="aspect-square w-full"
            />
          ))}
        </div>
      </div>

      {/* 4. Mystery Member Detective */}
      {allPlayers.length >= 2 ? (
        <div className="rounded-2xl border border-[#EAE3D8] bg-white p-5 dark:border-white/10 dark:bg-[#151221]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-[family-name:var(--font-display)] text-base font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
                Mystery Member Detective
              </h4>
              <p className="text-xs text-[#615A52] dark:text-[#B8B0C4]">
                Match the telemetry dossier to the right Pixels member · Streak: {mysteryStreak}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMysteryAnswer(null);
                setMysteryIdx((idx) => (idx + 1) % allPlayers.length);
              }}
              className="h-8 rounded-full border border-[#E4DDD2] px-3 text-xs font-semibold text-[#4A453E] dark:border-white/15 dark:text-[#D4CEC4]"
            >
              Next Clues
            </button>
          </div>
          {(() => {
            const target = allPlayers[mysteryIdx % allPlayers.length];
            const options = allPlayers.slice(0, 4);
            if (!options.some((o) => o.id === target.id)) {
              options[options.length - 1] = target;
            }
            const sortedOpts = [...options].sort((a, b) =>
              a.name.localeCompare(b.name)
            );
            return (
              <div className="mt-3 space-y-3">
                <div className="flex flex-wrap gap-2 rounded-xl border border-[#EAE3D8] bg-[#FAF7F2] px-3.5 py-2.5 font-mono text-xs text-[#1F1D1A] dark:border-white/10 dark:bg-[#1E1B2C] dark:text-[#F8F5EF]">
                  <span>Division: {target.label}</span>
                  <span>· Wing: {target.wing}</span>
                  <span>· Batch: {target.batch || "Open"}</span>
                  <span>· Score: {target.points} pts</span>
                  <span>· Initials: {target.name.split(" ").map((w) => w[0]).join("")}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {sortedOpts.map((opt) => {
                    const picked = mysteryAnswer === opt.id;
                    const isRight = opt.id === target.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          if (mysteryAnswer) return;
                          setMysteryAnswer(opt.id);
                          if (isRight) {
                            playSuccessChime(soundEnabled);
                            setMysteryStreak((s) => s + 1);
                          } else {
                            setMysteryStreak(0);
                          }
                        }}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                          mysteryAnswer && isRight
                            ? "border-[#1D7A46] bg-[#EAF7EF] text-[#1D7A46] dark:bg-emerald-500/20 dark:text-emerald-300"
                            : picked && !isRight
                              ? "border-rose-500 bg-rose-500/15 text-rose-400"
                              : "border-[#E4DDD2] bg-[#FAF7F2] text-[#1F1D1A] hover:border-[#E55B3C] dark:border-white/10 dark:bg-[#1E1B2C] dark:text-[#F8F5EF]"
                        }`}
                      >
                        {opt.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      ) : null}

      {/* 5. Campus Photo Challenge, Nickname & Buira Quote Generators */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-2xl border border-[#EAE3D8] bg-white p-4 dark:border-white/10 dark:bg-[#151221]">
          <div>
            <p className="font-mono text-[11px] font-semibold text-[#E55B3C]">
              NITA Photo Prompt
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#1F1D1A] dark:text-[#F8F5EF]">
              {PHOTO_CHALLENGES[challengeIdx]}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setChallengeIdx((i) => (i + 1) % PHOTO_CHALLENGES.length)
            }
            className="mt-3 inline-flex h-8 items-center justify-center gap-1 rounded-xl border border-[#E4DDD2] text-xs font-semibold text-[#4A453E] hover:bg-[#FAF7F2] dark:border-white/10 dark:text-[#D4CEC4]"
          >
            <Sparkle size={13} weight="fill" />
            <span>New Prompt</span>
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#EAE3D8] bg-white p-4 dark:border-white/10 dark:bg-[#151221]">
          <div>
            <p className="font-mono text-[11px] font-semibold text-[#4B3FA3] dark:text-[#C9C2FF]">
              Club Title Generator
            </p>
            <p className="mt-2 font-[family-name:var(--font-display)] text-base font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
              {CLUB_NICKNAMES[nicknameIdx]}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setNicknameIdx((i) => (i + 1) % CLUB_NICKNAMES.length)
            }
            className="mt-3 inline-flex h-8 items-center justify-center gap-1 rounded-xl border border-[#E4DDD2] text-xs font-semibold text-[#4A453E] hover:bg-[#FAF7F2] dark:border-white/10 dark:text-[#D4CEC4]"
          >
            <Trophy size={13} weight="fill" />
            <span>Roll Title</span>
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#EAE3D8] bg-white p-4 dark:border-white/10 dark:bg-[#151221]">
          <div>
            <p className="font-mono text-[11px] font-semibold text-[#1D7A46] dark:text-emerald-300">
              Buira Legend Line
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#1F1D1A] dark:text-[#F8F5EF]">
              {BUIRA_COMPLIMENTS[roastIdx]}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setRoastIdx((i) => (i + 1) % BUIRA_COMPLIMENTS.length)
            }
            className="mt-3 inline-flex h-8 items-center justify-center gap-1 rounded-xl border border-[#E4DDD2] text-xs font-semibold text-[#4A453E] hover:bg-[#FAF7F2] dark:border-white/10 dark:text-[#D4CEC4]"
          >
            <Sparkle size={13} weight="fill" />
            <span>Next Line</span>
          </button>
        </div>
      </div>
    </div>
  );
}
