"use client";

import { useMemo, useState } from "react";
import { Aperture, Camera, Sparkle, X } from "@phosphor-icons/react";

const APERTURE_STOPS = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16];
const SHUTTER_STOPS = [
  { label: "1/4000s", ev: -12 },
  { label: "1/1000s", ev: -10 },
  { label: "1/500s", ev: -9 },
  { label: "1/250s", ev: -8 },
  { label: "1/125s", ev: -7 },
  { label: "1/60s", ev: -6 },
  { label: "1/15s", ev: -4 },
  { label: "1/4s", ev: -2 },
];
const ISO_STOPS = [100, 200, 400, 800, 1600, 3200, 6400];

const SCENES = [
  {
    id: "golden",
    name: "Knowledge Park Golden Hour Portrait",
    ambientEv: 11,
    idealMaxF: 2.8,
    idealMinShutterIdx: 3, // <= 1/250s fast
    hint: "Needs creamy bokeh (wide aperture f/1.4-f/2.8) and balanced golden exposure.",
  },
  {
    id: "moksha",
    name: "Moksha Stage Light Trails",
    ambientEv: 6.5,
    idealMaxF: 8,
    idealMinShutterIdx: 6, // prefers slow shutter >= idx 6
    requiresSlowShutter: true,
    hint: "Capture crowd glow trails with slower shutter (1/15s or 1/4s) and clean low ISO.",
  },
  {
    id: "cricket",
    name: "NITA Sports Complex Action Freeze",
    ambientEv: 13.5,
    idealMaxF: 5.6,
    idealMinShutterIdx: 1, // >= 1/1000s
    requiresFastShutter: true,
    hint: "Freeze fast sprints crisp with 1/1000s or 1/4000s shutter speed.",
  },
  {
    id: "clock",
    name: "NIT Agartala Clock Tower Blue Hour",
    ambientEv: 7.5,
    idealMaxF: 11,
    idealMinShutterIdx: 5,
    requiresDeepDof: true,
    hint: "Keep stonework razor sharp edge-to-edge (f/5.6 - f/11) without blowing noise.",
  },
];

export function ExposureLabModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [apertureIdx, setApertureIdx] = useState(2); // f/2.8
  const [shutterIdx, setShutterIdx] = useState(3); // 1/250s
  const [isoIdx, setIsoIdx] = useState(2); // ISO 400
  const [bestScore, setBestScore] = useState<number>(0);

  const scene = SCENES[sceneIdx];
  const fStop = APERTURE_STOPS[apertureIdx];
  const shutter = SHUTTER_STOPS[shutterIdx];
  const iso = ISO_STOPS[isoIdx];

  const evaluation = useMemo(() => {
    // Compute Exposure Value difference from scene ambient
    // Standard EV100 = log2(N^2 / t); ISO shift = log2(ISO / 100)
    const apertureEv = Math.log2(fStop * fStop);
    const shutterTimeEv = -shutter.ev; // e.g. 1/250s => 8 stops
    const isoBoost = Math.log2(iso / 100);
    const cameraEv = apertureEv + shutterTimeEv - isoBoost;
    const evDelta = scene.ambientEv - cameraEv; // + = overexposed, - = underexposed

    let score = 100 - Math.min(60, Math.abs(evDelta) * 18);
    const notes: string[] = [];

    if (Math.abs(evDelta) <= 0.45) {
      notes.push("Meter balanced (0 EV zone)");
    } else if (evDelta > 0.45) {
      notes.push(`Overexposed (+${evDelta.toFixed(1)} EV)`);
    } else {
      notes.push(`Underexposed (${evDelta.toFixed(1)} EV)`);
    }

    if (scene.requiresFastShutter && shutterIdx > 1) {
      score -= 18;
      notes.push("Shutter too slow for sprint motion");
    } else if (scene.requiresSlowShutter && shutterIdx < 6) {
      score -= 18;
      notes.push("Use 1/15s or slower for stage trails");
    } else if (scene.requiresDeepDof && fStop < 5.6) {
      score -= 16;
      notes.push("Stop down to f/5.6+ for sharper architecture");
    } else if (scene.idealMaxF <= 2.8 && fStop > 2.8) {
      score -= 14;
      notes.push("Open lens wider (f/1.4-f/2.8) for portrait bokeh");
    }

    if (iso >= 3200) {
      score -= 10;
      notes.push("Heavy high-ISO grain detected");
    }

    const finalScore = Math.max(12, Math.min(100, Math.round(score)));
    return {
      evDelta,
      score: finalScore,
      brightness: Math.max(0.28, Math.min(1.85, 1 + evDelta * 0.25)),
      bgBlurPx: Math.max(0, (4 - apertureIdx) * 2.2),
      noiseOpacity: Math.min(0.42, isoIdx * 0.055),
      notes,
    };
  }, [scene, fStop, shutter.ev, iso, shutterIdx, apertureIdx, isoIdx]);

  if (!open) return null;

  function handleSnapShot() {
    setBestScore((b) => Math.max(b, evaluation.score));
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
        aria-label="Pixels Manual Exposure Triangle Lab"
        className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#EAE3D8] bg-[#FDFBF7] shadow-2xl dark:border-white/15 dark:bg-[#1A1727]"
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#EAE3D8] bg-white px-4 py-3.5 dark:border-white/10 dark:bg-[#151221] sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFEBE4] text-[#E55B3C] dark:bg-[#E55B3C]/20">
              <Aperture size={18} weight="bold" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate font-[family-name:var(--font-display)] text-base font-bold text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-lg">
                DSLR Exposure Triangle Lab
              </h3>
              <p className="truncate font-mono text-[11px] text-[#7C756B] dark:text-[#9890A6]">
                Dial Aperture, Shutter &amp; ISO · Best: {bestScore}%
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Exposure Lab"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E4DDD2] bg-[#FAF7F2] text-[#615A52] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4]"
          >
            <X size={15} weight="bold" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          {/* Scene Selector */}
          <div className="flex flex-wrap gap-1.5">
            {SCENES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSceneIdx(idx)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                  sceneIdx === idx
                    ? "bg-[#1F1D1A] text-white dark:bg-[#E55B3C]"
                    : "border border-[#E4DDD2] bg-white text-[#4A453E] dark:border-white/10 dark:bg-[#151221] dark:text-[#D4CEC4]"
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>

          {/* Live Simulated Optical Preview */}
          <div className="relative overflow-hidden rounded-2xl border border-[#2C273C] bg-[#16132B] p-5 text-white">
            <div
              className="relative flex h-44 flex-col items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-gradient-to-b from-[#231D4E] via-[#4C3889] to-[#EA7D58] transition-all duration-200"
              style={{ filter: `brightness(${evaluation.brightness})` }}
            >
              {/* Bokeh Background Orbs (Blurred by Aperture f-stop) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{ filter: `blur(${evaluation.bgBlurPx}px)` }}
              >
                <div className="absolute left-8 top-6 h-12 w-12 rounded-full bg-[#FBC59F]/60" />
                <div className="absolute right-10 top-10 h-16 w-16 rounded-full bg-[#FFE4B5]/50" />
                <div className="absolute bottom-6 left-1/3 h-10 w-10 rounded-full bg-[#FF8A65]/55" />
              </div>

              {/* High-ISO Digital Grain Layer */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:6px_6px]"
                style={{ opacity: evaluation.noiseOpacity }}
              />

              {/* Crisp Subject Plane */}
              <div className="relative z-10 rounded-xl border border-white/25 bg-black/35 px-4 py-2 text-center backdrop-blur-sm">
                <p className="font-mono text-[10px] uppercase tracking-widest text-[#FBC59F]">
                  {scene.name}
                </p>
                <p className="mt-1 font-mono text-2xl font-bold">
                  {evaluation.score}% Shot Rating
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <span>
                f/{fStop} · {shutter.label} · ISO {iso} ·{" "}
                {evaluation.evDelta >= 0 ? "+" : ""}
                {evaluation.evDelta.toFixed(1)} EV
              </span>
              <button
                type="button"
                onClick={handleSnapShot}
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#E55B3C] px-3.5 font-bold text-white active:scale-[0.96]"
              >
                <Camera size={14} weight="bold" />
                <span>Lock Exposure Score</span>
              </button>
            </div>
          </div>

          <p className="rounded-xl border border-[#EAE3D8] bg-white px-3.5 py-2 text-xs text-[#4A453E] dark:border-white/10 dark:bg-[#151221] dark:text-[#D4CEC4]">
            <Sparkle size={12} weight="fill" className="mr-1.5 inline text-[#E55B3C]" />
            <strong>Brief:</strong> {scene.hint}{" "}
            <span className="font-mono text-[#E55B3C]">
              ({evaluation.notes.join(" | ")})
            </span>
          </p>

          {/* Manual Dials */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#EAE3D8] bg-white p-3.5 dark:border-white/10 dark:bg-[#151221]">
              <div className="flex justify-between font-mono text-xs font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                <span>Aperture</span>
                <span className="text-[#E55B3C]">f/{fStop}</span>
              </div>
              <input
                type="range"
                min={0}
                max={APERTURE_STOPS.length - 1}
                value={apertureIdx}
                onChange={(e) => setApertureIdx(Number(e.target.value))}
                aria-label="Aperture f-stop slider"
                className="mt-2 w-full accent-[#E55B3C]"
              />
            </div>

            <div className="rounded-2xl border border-[#EAE3D8] bg-white p-3.5 dark:border-white/10 dark:bg-[#151221]">
              <div className="flex justify-between font-mono text-xs font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                <span>Shutter</span>
                <span className="text-[#E55B3C]">{shutter.label}</span>
              </div>
              <input
                type="range"
                min={0}
                max={SHUTTER_STOPS.length - 1}
                value={shutterIdx}
                onChange={(e) => setShutterIdx(Number(e.target.value))}
                aria-label="Shutter speed slider"
                className="mt-2 w-full accent-[#E55B3C]"
              />
            </div>

            <div className="rounded-2xl border border-[#EAE3D8] bg-white p-3.5 dark:border-white/10 dark:bg-[#151221]">
              <div className="flex justify-between font-mono text-xs font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                <span>ISO</span>
                <span className="text-[#E55B3C]">{iso}</span>
              </div>
              <input
                type="range"
                min={0}
                max={ISO_STOPS.length - 1}
                value={isoIdx}
                onChange={(e) => setIsoIdx(Number(e.target.value))}
                aria-label="ISO sensitivity slider"
                className="mt-2 w-full accent-[#E55B3C]"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
