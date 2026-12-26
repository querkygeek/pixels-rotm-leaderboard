"use client";

import { useEffect, useState } from "react";
import {
  ArrowsCounterClockwise,
  Camera,
  Eye,
  GridFour,
  Palette,
  Sparkle,
  X,
} from "@phosphor-icons/react";
import {
  DEFAULT_STUDIO_SETTINGS,
  updateDesignStudioSettings,
  useDesignStudio,
  type AccentPreset,
  type TypographyMood,
} from "@/lib/designStudio";

const ACCENTS: Array<{ id: AccentPreset; label: string; dot: string }> = [
  { id: "coral", label: "Sunset", dot: "#E55B3C" },
  { id: "gold", label: "Kodak", dot: "#D97706" },
  { id: "emerald", label: "Fuji", dot: "#10B981" },
  { id: "violet", label: "Prism", dot: "#7C3AED" },
];

const TYPO_MOODS: Array<{ id: TypographyMood; label: string }> = [
  { id: "editorial", label: "Serif" },
  { id: "swiss", label: "Grotesk" },
  { id: "mono", label: "Mono" },
];

export function DesignStudioDock({
  onOpenWrapped,
}: {
  onOpenWrapped: () => void;
}) {
  const studio = useDesignStudio();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;

      const key = e.key.toLowerCase();
      if (key === "t") {
        const isDark = document.documentElement.classList.contains("dark");
        const next = isDark ? "light" : "dark";
        document.documentElement.classList.toggle("dark", next === "dark");
        try {
          localStorage.setItem("pixels-theme", next);
        } catch {
          // ignore
        }
        window.dispatchEvent(new Event("pixels-theme-change"));
      } else if (key === "g") {
        updateDesignStudioSettings((prev) => ({
          ...prev,
          viewfinderGrid: !prev.viewfinderGrid,
        }));
      } else if (key === "w") {
        onOpenWrapped();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onOpenWrapped]);

  return (
    <div className="no-print fixed bottom-5 right-5 z-40">
      {open ? (
        <div className="w-[310px] rounded-3xl border border-[#EAE3D8] bg-white/95 p-4 shadow-2xl backdrop-blur-xl dark:border-white/15 dark:bg-[#191625]/95">
          <div className="flex items-center justify-between border-b border-[#EFE9DF] pb-3 dark:border-white/10">
            <div className="flex items-center gap-2">
              <Palette size={16} weight="duotone" className="text-[#E55B3C]" />
              <span className="font-[family-name:var(--font-display)] text-sm font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                Pixels Design Studio
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  updateDesignStudioSettings(DEFAULT_STUDIO_SETTINGS)
                }
                title="Reset Studio Defaults"
                aria-label="Reset Studio Defaults"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#7C756B] hover:bg-[#FAF7F2] hover:text-[#1F1D1A] dark:hover:bg-white/10 dark:hover:text-white"
              >
                <ArrowsCounterClockwise size={14} weight="bold" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Design Studio"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#7C756B] hover:bg-[#FAF7F2] hover:text-[#1F1D1A] dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X size={14} weight="bold" />
              </button>
            </div>
          </div>

          {/* Accent Presets */}
          <div className="mt-3">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7C756B] dark:text-[#9890A6]">
              Film Color Accent
            </p>
            <div className="mt-1.5 grid grid-cols-4 gap-1.5">
              {ACCENTS.map((item) => {
                const active = studio.accent === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      updateDesignStudioSettings({ accent: item.id })
                    }
                    className={`flex flex-col items-center gap-1 rounded-xl border py-1.5 text-[11px] font-semibold transition-colors ${
                      active
                        ? "border-[#1F1D1A] bg-[#FAF7F2] text-[#1F1D1A] dark:border-white dark:bg-white/10 dark:text-white"
                        : "border-[#EFE9DF] text-[#615A52] dark:border-white/10 dark:text-[#B8B0C4]"
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: item.dot }}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Typography Mood */}
          <div className="mt-3">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7C756B] dark:text-[#9890A6]">
              Display Typography
            </p>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {TYPO_MOODS.map((t) => {
                const active = studio.typography === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      updateDesignStudioSettings({ typography: t.id })
                    }
                    className={`rounded-xl border py-1.5 font-mono text-[11px] font-semibold ${
                      active
                        ? "border-[#E55B3C] bg-[#FFEBE4] text-[#C94426] dark:bg-[#E55B3C]/20 dark:text-[#F7967D]"
                        : "border-[#EFE9DF] text-[#615A52] dark:border-white/10 dark:text-[#B8B0C4]"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Studio Toggles */}
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            <StudioTogglePill
              label="Grid (G)"
              active={studio.viewfinderGrid}
              icon={<GridFour size={13} weight="bold" />}
              onClick={() =>
                updateDesignStudioSettings({
                  viewfinderGrid: !studio.viewfinderGrid,
                })
              }
            />
            <StudioTogglePill
              label="B&W Print"
              active={studio.monochrome}
              icon={<Eye size={13} weight="bold" />}
              onClick={() =>
                updateDesignStudioSettings({ monochrome: !studio.monochrome })
              }
            />
            <StudioTogglePill
              label="EXIF Tags"
              active={studio.showExif}
              icon={<Camera size={13} weight="bold" />}
              onClick={() =>
                updateDesignStudioSettings({ showExif: !studio.showExif })
              }
            />
            <StudioTogglePill
              label="Scanlines"
              active={studio.scanlines}
              icon={<Sparkle size={13} weight="bold" />}
              onClick={() =>
                updateDesignStudioSettings({ scanlines: !studio.scanlines })
              }
            />
            <StudioTogglePill
              label="Film Grain"
              active={studio.filmGrain}
              onClick={() =>
                updateDesignStudioSettings({ filmGrain: !studio.filmGrain })
              }
            />
            <StudioTogglePill
              label={studio.density === "compact" ? "Compact" : "Cozy Rows"}
              active={studio.density === "compact"}
              onClick={() =>
                updateDesignStudioSettings({
                  density: studio.density === "compact" ? "cozy" : "compact",
                })
              }
            />
            <StudioTogglePill
              label="Aurora Orbs"
              active={studio.auroraParticles}
              onClick={() =>
                updateDesignStudioSettings({
                  auroraParticles: !studio.auroraParticles,
                })
              }
            />
            <StudioTogglePill
              label="3D Tilt+"
              active={studio.enhancedTilt}
              onClick={() =>
                updateDesignStudioSettings({
                  enhancedTilt: !studio.enhancedTilt,
                })
              }
            />
          </div>

          <p className="mt-3 border-t border-[#EFE9DF] pt-2 text-center font-mono text-[10px] text-[#7C756B] dark:border-white/10 dark:text-[#9890A6]">
            Keys: T Theme · G Grid · W Wrapped · ⌘K Search
          </p>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Pixels Design Studio"
          className="inline-flex h-10 items-center gap-2 rounded-full border border-[#EAE3D8] bg-white/95 px-4 font-mono text-xs font-bold text-[#1F1D1A] shadow-lg backdrop-blur-md transition-transform hover:-translate-y-0.5 active:scale-[0.97] dark:border-white/15 dark:bg-[#1E1B2C]/95 dark:text-[#F8F5EF]"
        >
          <Palette size={15} weight="duotone" className="text-[#E55B3C]" />
          <span>Design Studio</span>
        </button>
      )}
    </div>
  );
}

function StudioTogglePill({
  label,
  active,
  icon,
  onClick,
}: {
  label: string;
  active: boolean;
  icon?: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-xl border px-2 font-mono text-[11px] font-semibold transition-colors ${
        active
          ? "border-[#E55B3C] bg-[#FFF3EC] text-[#C94426] dark:bg-[#E55B3C]/20 dark:text-[#F7967D]"
          : "border-[#EFE9DF] bg-[#FAF7F2] text-[#615A52] dark:border-white/10 dark:bg-[#151221] dark:text-[#B8B0C4]"
      }`}
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  );
}
