"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  ArrowsClockwise,
  Check,
  Copy,
  DownloadSimple,
  Printer,
  QrCode,
  Shuffle,
  SlidersHorizontal,
} from "@phosphor-icons/react";
import {
  ACCENT_PRESETS,
  LUT_PRESETS,
  downloadLeaderboardPosterPng,
  exportStandingsCsv,
  exportStandingsJson,
  formatWhatsAppSummary,
  type AccentPresetId,
  type DensityMode,
  type LutPresetId,
} from "@/lib/studio-utils";
import type { LeaderboardSnapshot } from "@/lib/types";

interface ToolsTabProps {
  snapshot: LeaderboardSnapshot;
  lut: LutPresetId;
  setLut: (v: LutPresetId) => void;
  accent: AccentPresetId;
  setAccent: (v: AccentPresetId) => void;
  density: DensityMode;
  setDensity: (v: DensityMode) => void;
  soundEnabled: boolean;
  setSoundEnabled: (v: boolean) => void;
  viewfinder: boolean;
  setViewfinder: (v: boolean) => void;
  highContrast: boolean;
  setHighContrast: (v: boolean) => void;
  spotlightFocus: boolean;
  setSpotlightFocus: (v: boolean) => void;
  syncSeconds: number;
  setSyncSeconds: (v: number) => void;
  onOpenKiosk: () => void;
  onTriggerConfetti: () => void;
  onSelectMember: (kind: "ranger" | "buira", id: string) => void;
}

export function ToolsTab({
  snapshot,
  lut,
  setLut,
  accent,
  setAccent,
  density,
  setDensity,
  soundEnabled,
  setSoundEnabled,
  viewfinder,
  setViewfinder,
  highContrast,
  setHighContrast,
  spotlightFocus,
  setSpotlightFocus,
  syncSeconds,
  setSyncSeconds,
  onOpenKiosk,
  onTriggerConfetti,
  onSelectMember,
}: ToolsTabProps) {
  // 1. What-If Point Simulator
  const [simId, setSimId] = useState<string>(snapshot.rangers[1]?.id ?? snapshot.rangers[0]?.id ?? "");
  const [simBonus, setSimBonus] = useState<number>(25);

  const simResult = useMemo(() => {
    const target = snapshot.rangers.find((r) => r.id === simId) ?? snapshot.rangers[0];
    if (!target) return null;
    const projectedPoints = target.points + simBonus;
    const simulatedRank =
      1 +
      snapshot.rangers.filter(
        (r) => r.id !== target.id && r.points > projectedPoints
      ).length;
    const currentRank =
      snapshot.rangers.findIndex((r) => r.id === target.id) + 1;
    return { target, currentRank, simulatedRank, projectedPoints };
  }, [snapshot.rangers, simId, simBonus]);

  // 2. Spotlight Roulette
  const [rouletteResult, setRouletteResult] = useState<string | null>(null);
  function spinRoulette() {
    const pool = [
      ...snapshot.rangers.map((r) => ({ kind: "ranger" as const, id: r.id, name: r.name })),
      ...(snapshot.buiras ?? []).map((b) => ({ kind: "buira" as const, id: b.id, name: b.name })),
    ];
    if (pool.length === 0) return;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setRouletteResult(picked.name);
    onSelectMember(picked.kind, picked.id);
  }

  // 3. Real Scannable QR Code SVG
  const [qrTargetId, setQrTargetId] = useState<string>("home");
  const [qrSvg, setQrSvg] = useState<string>("");
  const [waCopied, setWaCopied] = useState(false);

  const qrUrl = useMemo(() => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://rotm.pixelsnita.in";
    return qrTargetId === "home"
      ? origin
      : `${origin}/?card=${encodeURIComponent(qrTargetId)}`;
  }, [qrTargetId]);

  useEffect(() => {
    let active = true;
    QRCode.toString(qrUrl, {
      type: "svg",
      margin: 1,
      width: 160,
      color: { dark: "#1F1D1A", light: "#FFFFFF" },
    })
      .then((svg) => {
        if (active) setQrSvg(svg);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [qrUrl]);

  async function copyWhatsApp() {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://rotm.pixelsnita.in";
    const text = formatWhatsAppSummary(snapshot, origin);
    await navigator.clipboard.writeText(text);
    setWaCopied(true);
    setTimeout(() => setWaCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      {/* What-If Simulator */}
      <div className="rounded-2xl border border-[#EAE3D8] bg-white p-5 dark:border-white/10 dark:bg-[#151221]">
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={17} weight="bold" className="text-[#E55B3C]" />
          <h4 className="font-[family-name:var(--font-display)] text-base font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
            What-If Rank Simulator
          </h4>
        </div>
        {simResult ? (
          <div className="mt-4 space-y-3">
            <select
              value={simResult.target.id}
              onChange={(e) => setSimId(e.target.value)}
              aria-label="Select Ranger for simulator"
              className="h-9 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 text-sm font-semibold text-[#1F1D1A] dark:border-white/15 dark:bg-[#1E1B2C] dark:text-[#F8F5EF]"
            >
              {snapshot.rangers.map((r, i) => (
                <option key={r.id} value={r.id}>
                  #{i + 1} {r.name} ({r.points} pts)
                </option>
              ))}
            </select>
            <div>
              <div className="flex justify-between font-mono text-xs text-[#615A52] dark:text-[#B8B0C4]">
                <span>Hypothetical Bonus: +{simBonus} pts</span>
                <span>Projected Total: {simResult.projectedPoints} pts</span>
              </div>
              <input
                type="range"
                min={0}
                max={200}
                step={5}
                value={simBonus}
                onChange={(e) => setSimBonus(Number(e.target.value))}
                className="mt-2 w-full accent-[#E55B3C]"
              />
            </div>
            <p className="rounded-xl bg-[#FAF7F2] px-3.5 py-2.5 font-mono text-xs font-semibold text-[#1F1D1A] dark:bg-[#1E1B2C] dark:text-[#F8F5EF]">
              Rank #{simResult.currentRank} -&gt; Projected Rank #
              {simResult.simulatedRank}
            </p>
          </div>
        ) : (
          <p className="mt-2 text-xs text-[#7C756B]">
            Add Rangers to simulate rank jumps.
          </p>
        )}
      </div>

      {/* Camera FX, LUTs & Display Modes */}
      <div className="rounded-2xl border border-[#EAE3D8] bg-white p-5 dark:border-white/10 dark:bg-[#151221]">
        <h4 className="font-[family-name:var(--font-display)] text-base font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
          Camera FX, Film LUTs &amp; Display
        </h4>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {LUT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setLut(preset.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                lut === preset.id
                  ? "bg-[#1F1D1A] text-white dark:bg-[#E55B3C]"
                  : "border border-[#E4DDD2] bg-[#FAF7F2] text-[#4A453E] dark:border-white/10 dark:bg-[#1E1B2C] dark:text-[#D4CEC4]"
              }`}
            >
              {preset.name}
            </button>
          ))}
        </div>

        <p className="mt-4 font-mono text-[11px] font-semibold uppercase text-[#7C756B]">
          Accent Color Preview
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {ACCENT_PRESETS.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setAccent(a.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                accent === a.id
                  ? "border-[#1F1D1A] bg-[#FAF7F2] dark:border-white"
                  : "border-[#E4DDD2] dark:border-white/10"
              }`}
            >
              <span
                style={{ backgroundColor: a.primary }}
                className="h-3 w-3 rounded-full"
              />
              <span>{a.name}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <ToggleChip
            label="DSLR Viewfinder"
            active={viewfinder}
            onClick={() => setViewfinder(!viewfinder)}
          />
          <ToggleChip
            label="Shutter Sound FX"
            active={soundEnabled}
            onClick={() => setSoundEnabled(!soundEnabled)}
          />
          <ToggleChip
            label="Spotlight Focus"
            active={spotlightFocus}
            onClick={() => setSpotlightFocus(!spotlightFocus)}
          />
          <ToggleChip
            label="High-Contrast A11y"
            active={highContrast}
            onClick={() => setHighContrast(!highContrast)}
          />
          <button
            type="button"
            onClick={onOpenKiosk}
            className="rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#1F1D1A] hover:border-[#E55B3C] dark:border-white/10 dark:bg-[#1E1B2C] dark:text-[#F8F5EF]"
          >
            Launch TV Kiosk
          </button>
          <button
            type="button"
            onClick={onTriggerConfetti}
            className="rounded-xl bg-[#FFEBE4] px-3 py-2 text-xs font-bold text-[#C94426] hover:bg-[#FFD8CA] dark:bg-[#E55B3C]/20 dark:text-[#F7967D]"
          >
            Confetti Burst
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <p className="font-mono text-[11px] font-semibold text-[#7C756B]">
              Row Density
            </p>
            <div className="mt-1.5 flex gap-1.5">
              {(["compact", "comfortable", "showcase"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDensity(d)}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-semibold capitalize ${
                    density === d
                      ? "bg-[#1F1D1A] text-white dark:bg-[#E55B3C]"
                      : "border border-[#E4DDD2] dark:border-white/10"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="font-mono text-[11px] font-semibold text-[#7C756B]">
              Live Auto-Sync
            </p>
            <div className="mt-1.5 flex gap-1.5">
              {[
                { s: 5, l: "5s" },
                { s: 15, l: "15s" },
                { s: 60, l: "60s" },
                { s: 0, l: "Off" },
              ].map((opt) => (
                <button
                  key={opt.l}
                  type="button"
                  onClick={() => setSyncSeconds(opt.s)}
                  className={`flex-1 rounded-lg py-1.5 font-mono text-xs font-semibold ${
                    syncSeconds === opt.s
                      ? "bg-[#1F1D1A] text-white dark:bg-[#E55B3C]"
                      : "border border-[#E4DDD2] dark:border-white/10"
                  }`}
                >
                  {opt.l}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Exports, QR Code & Roulette */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#EAE3D8] bg-white p-5 dark:border-white/10 dark:bg-[#151221]">
          <div className="flex items-center gap-2">
            <QrCode size={17} weight="bold" className="text-[#E55B3C]" />
            <h4 className="font-[family-name:var(--font-display)] text-base font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
              Scannable QR Studio
            </h4>
          </div>
          <select
            value={qrTargetId}
            onChange={(e) => setQrTargetId(e.target.value)}
            aria-label="QR destination"
            className="mt-3 h-9 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-2.5 text-xs font-semibold text-[#1F1D1A] dark:border-white/15 dark:bg-[#1E1B2C] dark:text-[#F8F5EF]"
          >
            <option value="home">Main Leaderboard (rotm.pixelsnita.in)</option>
            {snapshot.rangers.map((r) => (
              <option key={r.id} value={r.id}>
                Ranger Card: {r.name}
              </option>
            ))}
            {(snapshot.buiras ?? []).map((b) => (
              <option key={b.id} value={b.id}>
                Buira Card: {b.name}
              </option>
            ))}
          </select>
          {qrSvg ? (
            <div
              className="mx-auto mt-3 flex h-40 w-40 items-center justify-center rounded-xl border border-[#EAE3D8] bg-white p-2"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
          ) : null}
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#EAE3D8] bg-white p-5 dark:border-white/10 dark:bg-[#151221]">
          <div>
            <h4 className="font-[family-name:var(--font-display)] text-base font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
              Exports &amp; Spotlight Roulette
            </h4>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => exportStandingsCsv(snapshot)}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#E4DDD2] text-xs font-semibold hover:bg-[#FAF7F2] dark:border-white/10"
              >
                <DownloadSimple size={14} />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => exportStandingsJson(snapshot)}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#E4DDD2] text-xs font-semibold hover:bg-[#FAF7F2] dark:border-white/10"
              >
                <DownloadSimple size={14} />
                <span>JSON</span>
              </button>
              <button
                type="button"
                onClick={() => void downloadLeaderboardPosterPng(snapshot)}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#E4DDD2] text-xs font-semibold hover:bg-[#FAF7F2] dark:border-white/10"
              >
                <DownloadSimple size={14} />
                <span>Poster PNG</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#E4DDD2] text-xs font-semibold hover:bg-[#FAF7F2] dark:border-white/10"
              >
                <Printer size={14} />
                <span>Print View</span>
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-2 border-t border-[#EFE9DF] pt-4 dark:border-white/10">
            <button
              type="button"
              onClick={() => void copyWhatsApp()}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] text-xs font-semibold text-[#1F1D1A] dark:border-white/10 dark:bg-[#1E1B2C] dark:text-[#F8F5EF]"
            >
              {waCopied ? (
                <>
                  <Check size={14} className="text-[#1D7A46]" />
                  <span>Copied WhatsApp Summary</span>
                </>
              ) : (
                <>
                  <Copy size={14} />
                  <span>Copy WhatsApp Standings</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={spinRoulette}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[#1F1D1A] text-xs font-semibold text-white dark:bg-[#E55B3C]"
            >
              <Shuffle size={14} weight="bold" />
              <span>
                {rouletteResult
                  ? `Spotlighted: ${rouletteResult}`
                  : "Random Spotlight Roulette"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ToggleChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
        active
          ? "border-[#E55B3C] bg-[#FFEBE4] text-[#C94426] dark:bg-[#E55B3C]/20 dark:text-[#F7967D]"
          : "border-[#E4DDD2] bg-[#FAF7F2] text-[#4A453E] dark:border-white/10 dark:bg-[#1E1B2C] dark:text-[#D4CEC4]"
      }`}
    >
      <span className="truncate">{label}</span>
      <ArrowsClockwise size={12} className="ml-1 shrink-0 opacity-70" />
    </button>
  );
}
