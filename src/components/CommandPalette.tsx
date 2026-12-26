"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowsClockwise,
  ArrowsLeftRight,
  ChartLineUp,
  Crown,
  MagnifyingGlass,
  Medal,
  MonitorPlay,
  Sliders,
  Sparkle,
  Sun,
  Trophy,
  X,
} from "@phosphor-icons/react";
import { getInitials } from "@/lib/format";
import type { BuiraEntry, Ranger } from "@/lib/types";
import type { SelectedShowcaseEntry } from "./CollectorCardModal";

interface CommandItem {
  id: string;
  group: "Actions" | "Rangers" | "Buiras" | "Wings";
  title: string;
  subtitle: string;
  keywords: string;
  badge?: string;
  onSelect: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  rangers: Array<Ranger & { rank: number }>;
  buiras: Array<BuiraEntry & { rank: number }>;
  wings: string[];
  onSelectEntry: (entry: SelectedShowcaseEntry) => void;
  onSelectWing: (wing: string) => void;
  onToggleCompare: () => void;
  onOpenSimulator: () => void;
  onOpenWrapped: () => void;
  onOpenTvMode: () => void;
  onTriggerCelebrate: () => void;
  onRefresh: () => void;
}

export function CommandPalette({
  open,
  onClose,
  rangers,
  buiras,
  wings,
  onSelectEntry,
  onSelectWing,
  onToggleCompare,
  onOpenSimulator,
  onOpenWrapped,
  onOpenTvMode,
  onTriggerCelebrate,
  onRefresh,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  function toggleSiteTheme() {
    const isDark = document.documentElement.classList.contains("dark");
    const next = isDark ? "light" : "dark";
    if (next === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    try {
      localStorage.setItem("pixels-theme", next);
    } catch {
      // ignore storage quota errors
    }
    window.dispatchEvent(new Event("pixels-theme-change"));
  }

  const allItems = useMemo<CommandItem[]>(() => {
    const actions: CommandItem[] = [
      {
        id: "act-wrapped",
        group: "Actions",
        title: "Open Pixels Wrapped",
        subtitle: "4-slide animated monthly highlight reel",
        keywords: "wrapped story recap highlights summary",
        badge: "Story",
        onSelect: () => {
          onClose();
          onOpenWrapped();
        },
      },
      {
        id: "act-sim",
        group: "Actions",
        title: "What-If Rank Simulator",
        subtitle: "Test upcoming mission points and preview rank jumps",
        keywords: "simulator what if calculate rank points",
        badge: "Tool",
        onSelect: () => {
          onClose();
          onOpenSimulator();
        },
      },
      {
        id: "act-tv",
        group: "Actions",
        title: "Club Room TV / Stage Mode",
        subtitle: "Fullscreen auto-cycling showcase for club screen or events",
        keywords: "tv stage presentation fullscreen broadcast",
        badge: "Live",
        onSelect: () => {
          onClose();
          onOpenTvMode();
        },
      },
      {
        id: "act-duel",
        group: "Actions",
        title: "Toggle Head-to-Head Duel",
        subtitle: "Compare any two Rangers side by side",
        keywords: "compare duel versus battle",
        onSelect: () => {
          onClose();
          onToggleCompare();
        },
      },
      {
        id: "act-celebrate",
        group: "Actions",
        title: "Golden Hour Shutter Celebrate",
        subtitle: "Trigger celebratory flash & confetti for the #1 Ranger",
        keywords: "confetti gold celebrate flash easter egg",
        onSelect: () => {
          onClose();
          onTriggerCelebrate();
        },
      },
      {
        id: "act-theme",
        group: "Actions",
        title: "Switch Light / Dark Theme",
        subtitle: "Toggle Pixels website color mode",
        keywords: "dark light mode theme color",
        onSelect: () => {
          toggleSiteTheme();
          onClose();
        },
      },
      {
        id: "act-refresh",
        group: "Actions",
        title: "Sync Live Standings",
        subtitle: "Fetch latest points and cheers from server",
        keywords: "refresh sync reload update",
        onSelect: () => {
          onClose();
          onRefresh();
        },
      },
    ];

    const rangerItems: CommandItem[] = rangers.map((r) => ({
      id: `rng-${r.id}`,
      group: "Rangers",
      title: r.name,
      subtitle: `${r.wing}${r.batch ? ` - Batch ${r.batch}` : ""}`,
      keywords: `${r.name} ${r.wing} ${r.batch} ranger`,
      badge: `#${r.rank} · ${r.points} pts`,
      onSelect: () => {
        onClose();
        onSelectEntry({ kind: "ranger", item: r, rank: r.rank });
      },
    }));

    const buiraItems: CommandItem[] = buiras.map((b) => ({
      id: `bui-${b.id}`,
      group: "Buiras",
      title: b.name,
      subtitle: `${b.wing}${b.note ? ` - ${b.note}` : ""}`,
      keywords: `${b.name} ${b.wing} ${b.batch} buira`,
      badge: `Buira #${b.rank} · ${b.points} pts`,
      onSelect: () => {
        onClose();
        onSelectEntry({ kind: "buira", item: b, rank: b.rank });
      },
    }));

    const wingItems: CommandItem[] = wings
      .filter((w) => w !== "All")
      .map((w) => ({
        id: `wing-${w}`,
        group: "Wings",
        title: `Filter Wing: ${w}`,
        subtitle: "Jump to Full Leaderboard filtered by this wing",
        keywords: `${w} wing filter`,
        onSelect: () => {
          onClose();
          onSelectWing(w);
          document.getElementById("standings")?.scrollIntoView({ behavior: "smooth" });
        },
      }));

    return [...actions, ...rangerItems, ...buiraItems, ...wingItems];
  }, [
    rangers,
    buiras,
    wings,
    onClose,
    onOpenWrapped,
    onOpenSimulator,
    onOpenTvMode,
    onToggleCompare,
    onTriggerCelebrate,
    onRefresh,
    onSelectEntry,
    onSelectWing,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 14);
    return allItems
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q)
      )
      .slice(0, 16);
  }, [allItems, query]);

  const clampedIndex = filtered.length === 0 ? 0 : Math.min(activeIndex, filtered.length - 1);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length === 0 ? 0 : (prev + 1) % filtered.length
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length === 0
            ? 0
            : (prev - 1 + filtered.length) % filtered.length
        );
      } else if (e.key === "Enter" && filtered[clampedIndex]) {
        e.preventDefault();
        filtered[clampedIndex].onSelect();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, filtered, clampedIndex, onClose]);

  if (!open) return null;

  function renderIcon(item: CommandItem) {
    if (item.id === "act-wrapped") return <Sparkle size={16} weight="duotone" className="text-[#E55B3C]" />;
    if (item.id === "act-sim") return <Sliders size={16} weight="bold" className="text-[#4B3FA3] dark:text-[#C9C2FF]" />;
    if (item.id === "act-tv") return <MonitorPlay size={16} weight="bold" className="text-[#E55B3C]" />;
    if (item.id === "act-duel") return <ArrowsLeftRight size={16} weight="bold" />;
    if (item.id === "act-celebrate") return <Trophy size={16} weight="fill" className="text-amber-500" />;
    if (item.id === "act-theme") return <Sun size={16} weight="bold" />;
    if (item.id === "act-refresh") return <ArrowsClockwise size={16} weight="bold" />;
    if (item.group === "Wings") return <ChartLineUp size={16} weight="bold" />;
    if (item.group === "Buiras") return <Medal size={16} weight="fill" className="text-[#4B3FA3] dark:text-[#C9C2FF]" />;
    if (item.badge?.startsWith("#1 ")) return <Crown size={16} weight="fill" className="text-[#E55B3C]" />;
    return (
      <span className="font-mono text-[10px] font-bold">
        {getInitials(item.title)}
      </span>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-16 backdrop-blur-sm sm:pt-24"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Pixels Spotlight Command Palette"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-3xl border border-[#EAE3D8] bg-white shadow-2xl dark:border-white/15 dark:bg-[#191625]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#EFE9DF] px-4 py-3.5 dark:border-white/10">
          <MagnifyingGlass
            size={18}
            weight="bold"
            className="shrink-0 text-[#E55B3C]"
          />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Jump to any Ranger, Buira, Wing, or crazy mode..."
            className="w-full bg-transparent text-sm font-medium text-[#1F1D1A] placeholder:text-[#7C756B] focus:outline-none dark:text-[#F8F5EF] dark:placeholder:text-[#9890A6]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close spotlight"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E4DDD2] text-[#615A52] hover:text-[#1F1D1A] dark:border-white/10 dark:text-[#B8B0C4]"
          >
            <X size={13} weight="bold" />
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#7C756B] dark:text-[#9890A6]">
              No matching Rangers, Wings, or actions found.
            </p>
          ) : (
            <div className="space-y-1">
              {filtered.map((item, idx) => {
                const isSelected = idx === clampedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={item.onSelect}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors ${
                      isSelected
                        ? "bg-[#FFF3EC] text-[#1F1D1A] dark:bg-[#E55B3C]/20 dark:text-white"
                        : "text-[#4A453E] hover:bg-[#FAF7F2] dark:text-[#D4CEC4] dark:hover:bg-white/5"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#EAE3D8] bg-white text-[#1F1D1A] dark:border-white/10 dark:bg-[#262238] dark:text-[#F8F5EF]">
                        {renderIcon(item)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                          {item.title}
                        </p>
                        <p className="truncate text-xs text-[#615A52] dark:text-[#9890A6]">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {item.badge ? (
                        <span className="rounded-full border border-[#E4DDD2] bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#4A453E] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4]">
                          {item.badge}
                        </span>
                      ) : null}
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#7C756B] dark:text-[#9890A6]">
                        {item.group}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#EFE9DF] bg-[#FAF7F2] px-4 py-2 font-mono text-[11px] text-[#7C756B] dark:border-white/10 dark:bg-[#14111E] dark:text-[#9890A6]">
          <span>↑↓ navigate · Enter open · Esc close</span>
          <span>⌘K / Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}
