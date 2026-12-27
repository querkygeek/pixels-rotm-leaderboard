"use client";

import { useState } from "react";
import {
  ChartBar,
  GameController,
  MagnifyingGlass,
  SlidersHorizontal,
  Sparkle,
  X,
} from "@phosphor-icons/react";
import type {
  AccentPresetId,
  DensityMode,
  LutPresetId,
} from "@/lib/studio-utils";
import type { LeaderboardSnapshot } from "@/lib/types";
import { AnalyticsTab } from "./AnalyticsTab";
import { GamesTab } from "./GamesTab";
import { ToolsTab } from "./ToolsTab";

export type StudioTabId = "directory" | "analytics" | "games" | "tools";

export const FIFTY_FEATURES_CATALOG: Array<{
  num: number;
  title: string;
  group: string;
  tab: StudioTabId;
}> = [
  { num: 1, title: "Multi-Sort Leaderboard (Points, Recent, A-Z, Momentum, Avg)", group: "Leaderboard", tab: "directory" },
  { num: 2, title: "Batch / Graduation Year Filter Pills", group: "Leaderboard", tab: "directory" },
  { num: 3, title: "CSV Standings Export", group: "Exports", tab: "tools" },
  { num: 4, title: "JSON Snapshot Export", group: "Exports", tab: "tools" },
  { num: 5, title: "7-Day Momentum & Streak Tags", group: "Leaderboard", tab: "analytics" },
  { num: 6, title: "Gap-to-Next-Rank Live Counter", group: "Leaderboard", tab: "directory" },
  { num: 7, title: "Wing Power Rankings Bar Chart", group: "Analytics", tab: "analytics" },
  { num: 8, title: "Score Distribution Histogram", group: "Analytics", tab: "analytics" },
  { num: 9, title: "Efficiency (Average Points Per Award)", group: "Leaderboard", tab: "directory" },
  { num: 10, title: "Pin / Favorite Rangers Filter", group: "Leaderboard", tab: "directory" },
  { num: 11, title: "DSLR Viewfinder Rule-of-Thirds Overlay", group: "Camera FX", tab: "tools" },
  { num: 12, title: "5 Film LUT Color Grades (Portra, Velvia, Noir, Cyber)", group: "Camera FX", tab: "tools" },
  { num: 13, title: "Live EXIF Telemetry Bar", group: "Camera FX", tab: "tools" },
  { num: 14, title: "Synthesized Mechanical Shutter Sound FX", group: "Audio FX", tab: "tools" },
  { num: 15, title: "Confetti Cannon Celebration Burst", group: "FX", tab: "tools" },
  { num: 16, title: "Spotlight Focus Mode", group: "FX", tab: "tools" },
  { num: 17, title: "Row Density Switcher (Compact / Cozy / Showcase)", group: "Display", tab: "tools" },
  { num: 18, title: "Configurable Live Auto-Sync Interval", group: "Sync", tab: "tools" },
  { num: 19, title: "TV / Projector Kiosk Display Mode", group: "Display", tab: "tools" },
  { num: 20, title: "Scannable SVG QR Code Studio", group: "Tools", tab: "tools" },
  { num: 21, title: "3D Tilt Collector Card Skins (4 Themes)", group: "Cards", tab: "directory" },
  { num: 22, title: "Custom Tagline Stamp on PNG Export", group: "Cards", tab: "directory" },
  { num: 23, title: "Story (1080x1350) & Square (1080x1080) PNG Export", group: "Cards", tab: "directory" },
  { num: 24, title: "Vector SVG Achievement Badge Export", group: "Cards", tab: "directory" },
  { num: 25, title: "WhatsApp / Discord Standings Copy", group: "Sharing", tab: "tools" },
  { num: 26, title: "Dynamic Wing-Based Club Titles", group: "Cards", tab: "directory" },
  { num: 27, title: "Spotlight Roulette Random Picker", group: "Tools", tab: "tools" },
  { num: 28, title: "Buira Legend Line Generator", group: "Generators", tab: "games" },
  { num: 29, title: "What-If Point & Rank Simulator", group: "Tools", tab: "tools" },
  { num: 30, title: "28-Day Contribution Heatmap", group: "Analytics", tab: "analytics" },
  { num: 31, title: "Activity Feed Category Filter (All / Rangers / Buiras)", group: "Activity", tab: "directory" },
  { num: 32, title: "Activity Log Keyword Search", group: "Activity", tab: "directory" },
  { num: 33, title: "Expandable Full 60-Log Activity Feed", group: "Activity", tab: "directory" },
  { num: 34, title: "7-Day Top Gainer Spotlight", group: "Analytics", tab: "analytics" },
  { num: 35, title: "Milestone Tier Badges (50, 100, 250, 500, 1K)", group: "Leaderboard", tab: "directory" },
  { num: 36, title: "Combined All-Club Index (Rangers + Buiras)", group: "Analytics", tab: "analytics" },
  { num: 37, title: "Biggest Single Award Record Callout", group: "Analytics", tab: "analytics" },
  { num: 38, title: "Higher or Lower Live Pixels Trivia", group: "Arcade", tab: "games" },
  { num: 39, title: "1/125s Shutter Reaction Mini-Game", group: "Arcade", tab: "games" },
  { num: 40, title: "16x16 Pixel Mosaic Studio + PNG Export", group: "Arcade", tab: "games" },
  { num: 41, title: "NIT Agartala Campus Photo Prompt Generator", group: "Generators", tab: "games" },
  { num: 42, title: "Club Nickname & Title Roller", group: "Generators", tab: "games" },
  { num: 43, title: "Head-to-Head Duel Mode (Compare Two)", group: "Leaderboard", tab: "directory" },
  { num: 44, title: "Cmd+K / Ctrl+K Universal Command Palette", group: "Navigation", tab: "directory" },
  { num: 45, title: "Keyboard Shortcuts (/, V, K, T, ?)", group: "Navigation", tab: "directory" },
  { num: 46, title: "High-Contrast Accessibility Mode", group: "Accessibility", tab: "tools" },
  { num: 47, title: "Visitor Accent Color Previewer (5 Palettes)", group: "Display", tab: "tools" },
  { num: 48, title: "Top-5 Standings Poster PNG Generator", group: "Exports", tab: "tools" },
  { num: 49, title: "Print-Ready Hall of Fame Stylesheet", group: "Exports", tab: "tools" },
  { num: 50, title: "Shareable Deep-Links (?card=id) & Studio Drawer", group: "Sharing", tab: "directory" },
];

export function StudioDrawerModal({
  open,
  activeTab,
  setActiveTab,
  onClose,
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
  onSelectWing,
  onSelectMember,
}: {
  open: boolean;
  activeTab: StudioTabId;
  setActiveTab: (t: StudioTabId) => void;
  onClose: () => void;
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
  onSelectWing: (wing: string) => void;
  onSelectMember: (kind: "ranger" | "buira", id: string) => void;
}) {
  const [featureFilter, setFeatureFilter] = useState("");

  if (!open) return null;

  const filteredCatalog = FIFTY_FEATURES_CATALOG.filter((f) => {
    const q = featureFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      f.title.toLowerCase().includes(q) || f.group.toLowerCase().includes(q)
    );
  });

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#16132B]/70 p-3 backdrop-blur-sm sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Pixels Studio 50 Power-Ups"
        className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#EAE3D8] bg-[#FDFBF7] shadow-2xl dark:border-white/15 dark:bg-[#1A1727]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#EAE3D8] bg-white px-4 py-3.5 dark:border-white/10 dark:bg-[#151221] sm:px-5 sm:py-4">
          <div className="min-w-0">
            <h3 className="truncate font-[family-name:var(--font-display)] text-lg font-semibold text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-xl">
              Pixels Studio - 50 Power-Ups
            </h3>
            <p className="truncate text-xs text-[#615A52] dark:text-[#B8B0C4]">
              Analytics, camera FX, mini-games, QR studio, and exports.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Studio"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E4DDD2] bg-[#FAF7F2] text-[#4A453E] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4]"
          >
            <X size={15} weight="bold" />
          </button>
        </div>

        {/* Tab Strip */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-[#EAE3D8] bg-[#FAF7F2] px-4 py-2.5 dark:border-white/10 dark:bg-[#12101D] sm:flex-wrap sm:px-5">
          {[
            { id: "analytics" as const, label: "Analytics & Heatmap", Icon: ChartBar },
            { id: "games" as const, label: "Arcade & Generators", Icon: GameController },
            { id: "tools" as const, label: "Tools, QR & Camera FX", Icon: SlidersHorizontal },
            { id: "directory" as const, label: "All 50 Features", Icon: Sparkle },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition-colors ${
                activeTab === id
                  ? "bg-[#1F1D1A] text-white dark:bg-[#E55B3C]"
                  : "text-[#615A52] hover:bg-white dark:text-[#B8B0C4] dark:hover:bg-white/10"
              }`}
            >
              <Icon size={14} weight="bold" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === "analytics" ? (
            <AnalyticsTab
              snapshot={snapshot}
              onSelectWing={(wing) => {
                onSelectWing(wing);
                onClose();
              }}
              onSelectMember={(kind, id) => {
                onSelectMember(kind, id);
                onClose();
              }}
            />
          ) : activeTab === "games" ? (
            <GamesTab snapshot={snapshot} soundEnabled={soundEnabled} />
          ) : activeTab === "tools" ? (
            <ToolsTab
              snapshot={snapshot}
              lut={lut}
              setLut={setLut}
              accent={accent}
              setAccent={setAccent}
              density={density}
              setDensity={setDensity}
              soundEnabled={soundEnabled}
              setSoundEnabled={setSoundEnabled}
              viewfinder={viewfinder}
              setViewfinder={setViewfinder}
              highContrast={highContrast}
              setHighContrast={setHighContrast}
              spotlightFocus={spotlightFocus}
              setSpotlightFocus={setSpotlightFocus}
              syncSeconds={syncSeconds}
              setSyncSeconds={setSyncSeconds}
              onOpenKiosk={() => {
                onClose();
                onOpenKiosk();
              }}
              onTriggerConfetti={onTriggerConfetti}
              onSelectMember={(kind, id) => {
                onSelectMember(kind, id);
                onClose();
              }}
            />
          ) : (
            <div className="space-y-4">
              <div className="relative">
                <MagnifyingGlass
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7C756B]"
                />
                <input
                  type="search"
                  value={featureFilter}
                  onChange={(e) => setFeatureFilter(e.target.value)}
                  placeholder="Search all 50 features..."
                  className="h-10 w-full rounded-xl border border-[#E4DDD2] bg-white pl-10 pr-4 text-sm text-[#1F1D1A] placeholder:text-[#7C756B] focus:border-[#E55B3C] focus:outline-none dark:border-white/10 dark:bg-[#151221] dark:text-[#F8F5EF]"
                />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {filteredCatalog.map((f) => (
                  <button
                    key={f.num}
                    type="button"
                    onClick={() => {
                      if (f.tab !== "directory") {
                        setActiveTab(f.tab);
                      } else {
                        onClose();
                      }
                    }}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#EAE3D8] bg-white px-3.5 py-2.5 text-left text-xs transition-colors hover:border-[#E55B3C] dark:border-white/10 dark:bg-[#151221]"
                  >
                    <span className="font-medium text-[#1F1D1A] dark:text-[#F8F5EF]">
                      <span className="mr-2 font-mono font-bold text-[#E55B3C]">
                        #{f.num}
                      </span>
                      {f.title}
                    </span>
                    <span className="shrink-0 rounded-full bg-[#FAF7F2] px-2 py-0.5 font-mono text-[10px] text-[#615A52] dark:bg-white/10 dark:text-[#B8B0C4]">
                      {f.group}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
