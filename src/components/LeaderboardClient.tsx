"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import Image from "next/image";
import { MotionConfig, motion, useReducedMotion } from "motion/react";
import {
  Aperture,
  ArrowsClockwise,
  ArrowsLeftRight,
  Camera,
  Check,
  ClockCounterClockwise,
  Crown,
  Heart,
  Lightning,
  MagnifyingGlass,
  Medal,
  MonitorPlay,
  Sliders,
  Sparkle,
  Star,
  Sword,
  Target,
  Trophy,
} from "@phosphor-icons/react";
import { computeEntryBadges } from "@/lib/badges";
import { useDesignStudio } from "@/lib/designStudio";
import { formatRelativeTime, getInitials } from "@/lib/format";
import {
  ACCENT_PRESETS,
  LUT_PRESETS,
  getEarnedMilestones,
  getEfficiencyAvg,
  getMomentumPoints,
  playShutterSound,
  type AccentPresetId,
  type DensityMode,
  type LutPresetId,
  type SortMode,
} from "@/lib/studio-utils";
import type { LeaderboardSnapshot } from "@/lib/types";
import { getWingVisualMeta } from "@/lib/wingTheme";
import {
  CollectorCardModal,
  type SelectedShowcaseEntry,
} from "./CollectorCardModal";
import { BountyBoardModal } from "./crazy/BountyBoardModal";
import { CrowdPredictionsSection } from "./crazy/CrowdPredictionsSection";
import { ExposureLabModal } from "./crazy/ExposureLabModal";
import { KnockoutBracketModal } from "./crazy/KnockoutBracketModal";
import { SuperlativesSection } from "./crazy/SuperlativesSection";
import { TimeTravelReplayModal } from "./crazy/TimeTravelReplayModal";
import { DesignAtmosphere } from "./DesignAtmosphere";
import { DesignStudioDock } from "./DesignStudioDock";
import { PixelsContactSheet } from "./PixelsContactSheet";
import { PixelsWrappedModal } from "./PixelsWrappedModal";
import { RaceTrajectoryChart } from "./RaceTrajectoryChart";
import { SectionTimelineRail } from "./SectionTimelineRail";
import { ShutterConfettiBurst } from "./ShutterConfettiBurst";
import {
  CommandPaletteModal,
  type PaletteAction,
} from "./studio/CommandPaletteModal";
import { ConfettiOverlay } from "./studio/ConfettiOverlay";
import { DslrViewfinderOverlay } from "./studio/DslrViewfinderOverlay";
import { KioskDisplayOverlay } from "./studio/KioskDisplayOverlay";
import {
  StudioDrawerModal,
  type StudioTabId,
} from "./studio/StudioDrawerModal";
import {
  JaggedCutoutOutline,
  LiveCycleClock,
  TornPaperEdge,
} from "./TornPaperEdge";
import { TvStageMode } from "./TvStageMode";
import { VersusComparePanel } from "./VersusComparePanel";
import { WhatIfSimulatorModal } from "./WhatIfSimulatorModal";
import { WingWarSection } from "./WingWarSection";

interface LeaderboardClientProps {
  initialData: LeaderboardSnapshot;
}

const SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 320,
  damping: 30,
};

function subscribeLocation(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

function getCardParamSnapshot(): string | null {
  return new URLSearchParams(window.location.search).get("card");
}

function getCardParamServerSnapshot(): string | null {
  return null;
}

const EMPTY_PINS: string[] = [];
let cachedPinsRaw: string | null = null;
let cachedPinsArr: string[] = EMPTY_PINS;

function subscribePins(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("pixels-pins-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("pixels-pins-change", callback);
  };
}

function getPinsSnapshot(): string[] {
  try {
    const raw = window.localStorage.getItem("pixels_pinned_rangers");
    if (raw === cachedPinsRaw) return cachedPinsArr;
    cachedPinsRaw = raw;
    if (!raw) {
      cachedPinsArr = EMPTY_PINS;
    } else {
      const parsed = JSON.parse(raw);
      cachedPinsArr = Array.isArray(parsed) ? parsed : EMPTY_PINS;
    }
    return cachedPinsArr;
  } catch {
    return EMPTY_PINS;
  }
}

function getPinsServerSnapshot(): string[] {
  return EMPTY_PINS;
}

export function LeaderboardClient({ initialData }: LeaderboardClientProps) {
  const [data, setData] = useState<LeaderboardSnapshot>(initialData);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedWing, setSelectedWing] = useState<string>("All");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>(
    initialData.config.updatedAt
  );
  const [selectedEntry, setSelectedEntry] =
    useState<SelectedShowcaseEntry | null>(null);
  const [dismissedUrlCard, setDismissedUrlCard] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [tvOpen, setTvOpen] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  // Studio 50 Power-Ups State
  const [sortMode, setSortMode] = useState<SortMode>("points");
  const [selectedBatch, setSelectedBatch] = useState<string>("All");
  const pinnedIds = useSyncExternalStore(
    subscribePins,
    getPinsSnapshot,
    getPinsServerSnapshot
  );
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [lut, setLut] = useState<LutPresetId>("default");
  const [accent, setAccent] = useState<AccentPresetId>("coral");
  const [density, setDensity] = useState<DensityMode>("comfortable");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [viewfinder, setViewfinder] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [spotlightFocus, setSpotlightFocus] = useState(false);
  const [syncSeconds, setSyncSeconds] = useState(15);
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioTab, setStudioTab] = useState<StudioTabId>("analytics");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [kioskOpen, setKioskOpen] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [activityCategory, setActivityCategory] = useState<
    "all" | "ranger" | "buira"
  >("all");
  const [activitySearch, setActivitySearch] = useState("");
  const [showAllLogs, setShowAllLogs] = useState(false);

  // Additional Crazy Interactive Features State
  const [replayOpen, setReplayOpen] = useState(false);
  const [bracketOpen, setBracketOpen] = useState(false);
  const [exposureLabOpen, setExposureLabOpen] = useState(false);
  const [bountyOpen, setBountyOpen] = useState(false);

  const studio = useDesignStudio();
  const shouldReduceMotion = useReducedMotion();
  const urlCardId = useSyncExternalStore(
    subscribeLocation,
    getCardParamSnapshot,
    getCardParamServerSnapshot
  );

  const refreshLeaderboard = useCallback(async (manual = false) => {
    if (manual) setIsRefreshing(true);
    try {
      const res = await fetch("/api/leaderboard", { cache: "no-store" });
      if (!res.ok) return;
      const fresh = (await res.json()) as LeaderboardSnapshot;
      setData(fresh);
      setLastSyncedAt(new Date().toISOString());
    } catch {
      // keep existing snapshot on transient network hiccup
    } finally {
      if (manual) {
        setTimeout(() => setIsRefreshing(false), 300);
      }
    }
  }, []);

  useEffect(() => {
    const intervalId = setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshLeaderboard(false);
      }
    }, Math.max(5, syncSeconds) * 1000);

    const handleFocus = () => {
      void refreshLeaderboard(false);
    };

    window.addEventListener("focus", handleFocus);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
    };
  }, [refreshLeaderboard, syncSeconds]);

  const triggerCelebrate = useCallback(() => {
    setBurstKey((k) => k + 1);
    setConfettiKey((k) => k + 1);
    playShutterSound(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    let secretBuffer = "";
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }
      if (e.key === "Escape") {
        setPaletteOpen(false);
        setStudioOpen(false);
        setKioskOpen(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.key === "/") {
        e.preventDefault();
        document.getElementById("standings-search-input")?.focus();
        return;
      }
      if (e.key.toLowerCase() === "v" && !e.metaKey && !e.ctrlKey) {
        setViewfinder((prev) => !prev);
        return;
      }
      if (e.key.toLowerCase() === "k" && !e.metaKey && !e.ctrlKey) {
        setKioskOpen((prev) => !prev);
        return;
      }
      if (e.key.toLowerCase() === "t" && !e.metaKey && !e.ctrlKey) {
        setTvOpen((prev) => !prev);
        return;
      }
      if (e.key.toLowerCase() === "c" && !e.metaKey && !e.ctrlKey) {
        triggerCelebrate();
        return;
      }
      if (e.key === "?") {
        setStudioTab("directory");
        setStudioOpen(true);
        return;
      }
      if (e.key.length === 1) {
        secretBuffer = (secretBuffer + e.key.toLowerCase()).slice(-8);
        if (secretBuffer.endsWith("gold") || secretBuffer.endsWith("pixels")) {
          secretBuffer = "";
          triggerCelebrate();
        }
      }
    }
    function onOpenCommand() {
      setPaletteOpen(true);
    }
    function onOpenStudio() {
      setStudioOpen(true);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pixels-open-command", onOpenCommand);
    window.addEventListener("pixels-open-palette", onOpenCommand);
    window.addEventListener("pixels-open-studio", onOpenStudio);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pixels-open-command", onOpenCommand);
      window.removeEventListener("pixels-open-palette", onOpenCommand);
      window.removeEventListener("pixels-open-studio", onOpenStudio);
    };
  }, [triggerCelebrate]);

  const handleCheer = useCallback(async (id: string) => {
    setData((prev) => ({
      ...prev,
      cheers: {
        ...(prev.cheers ?? {}),
        [id]: ((prev.cheers ?? {})[id] ?? 0) + 1,
      },
    }));
    try {
      const res = await fetch("/api/cheers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) return;
      const payload = (await res.json()) as {
        cheers?: Record<string, number>;
      };
      if (payload.cheers) {
        setData((prev) => ({ ...prev, cheers: payload.cheers! }));
      }
    } catch {
      // keep optimistic cheer count on transient network issue
    }
  }, []);

  const handlePredictVote = useCallback(async (id: string) => {
    setData((prev) => ({
      ...prev,
      predictions: {
        ...(prev.predictions ?? {}),
        [id]: ((prev.predictions ?? {})[id] ?? 0) + 1,
      },
    }));
    try {
      const res = await fetch("/api/predictions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) return;
      const payload = (await res.json()) as {
        predictions?: Record<string, number>;
      };
      if (payload.predictions) {
        setData((prev) => ({ ...prev, predictions: payload.predictions! }));
      }
    } catch {
      // keep optimistic prediction vote count on transient network issue
    }
  }, []);

  const wings = useMemo(() => {
    const set = new Set<string>(data.rangers.map((r) => r.wing));
    return ["All", ...Array.from(set)];
  }, [data.rangers]);

  const batches = useMemo(() => {
    const set = new Set<string>(
      data.rangers.map((r) => r.batch).filter((b) => Boolean(b.trim()))
    );
    return ["All", ...Array.from(set).sort()];
  }, [data.rangers]);

  const rankedRangers = useMemo(() => {
    return data.rangers.map((ranger, index) => ({
      ...ranger,
      rank: index + 1,
    }));
  }, [data.rangers]);

  const filteredRangers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = rankedRangers.filter((r) => {
      const matchesWing = selectedWing === "All" || r.wing === selectedWing;
      const matchesBatch = selectedBatch === "All" || r.batch === selectedBatch;
      const matchesPin = !pinnedOnly || pinnedIds.includes(r.id);
      const matchesQuery =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.wing.toLowerCase().includes(q) ||
        r.batch.toLowerCase().includes(q);
      return matchesWing && matchesBatch && matchesPin && matchesQuery;
    });

    if (sortMode === "points") return list;

    return [...list].sort((a, b) => {
      if (sortMode === "name") return a.name.localeCompare(b.name);
      if (sortMode === "recent") {
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
      if (sortMode === "momentum") {
        const diff =
          getMomentumPoints(b.id, data.logs, 7) -
          getMomentumPoints(a.id, data.logs, 7);
        return diff !== 0 ? diff : b.points - a.points;
      }
      if (sortMode === "efficiency") {
        const diff =
          getEfficiencyAvg(b.id, b.points, data.logs) -
          getEfficiencyAvg(a.id, a.points, data.logs);
        return diff !== 0 ? diff : b.points - a.points;
      }
      return a.rank - b.rank;
    });
  }, [
    rankedRangers,
    searchQuery,
    selectedWing,
    selectedBatch,
    pinnedOnly,
    pinnedIds,
    sortMode,
    data.logs,
  ]);

  const filteredLogs = useMemo(() => {
    const buiraIds = new Set((data.buiras ?? []).map((b) => b.id));
    const q = activitySearch.trim().toLowerCase();
    return data.logs.filter((log) => {
      const isBuira =
        log.category === "buira" ||
        buiraIds.has(log.rangerId) ||
        log.rangerId.startsWith("buira_") ||
        log.rangerName.toLowerCase().includes("(buira)");
      if (activityCategory === "ranger" && isBuira) return false;
      if (activityCategory === "buira" && !isBuira) return false;
      if (!q) return true;
      return (
        log.rangerName.toLowerCase().includes(q) ||
        log.reason.toLowerCase().includes(q)
      );
    });
  }, [data.logs, data.buiras, activityCategory, activitySearch]);

  const togglePin = useCallback(
    (id: string) => {
      const current = getPinsSnapshot();
      const next = current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];
      try {
        const serialized = JSON.stringify(next);
        cachedPinsRaw = serialized;
        cachedPinsArr = next;
        window.localStorage.setItem("pixels_pinned_rangers", serialized);
        window.dispatchEvent(new Event("pixels-pins-change"));
      } catch {
        // ignore storage write failures
      }
    },
    []
  );

  const topThree = rankedRangers.slice(0, 3);
  const currentLeader = rankedRangers[0] ?? null;
  const leaderPoints = currentLeader?.points ?? 0;

  const leaderRecentLog = useMemo(() => {
    if (!currentLeader) return null;
    return data.logs.find((l) => l.rangerId === currentLeader.id) ?? null;
  }, [currentLeader, data.logs]);

  const rankedBuiras = useMemo(() => {
    return (data.buiras ?? []).map((b, idx) => ({
      ...b,
      rank: idx + 1,
    }));
  }, [data.buiras]);

  const effectiveSelectedEntry = useMemo<SelectedShowcaseEntry | null>(() => {
    if (selectedEntry) return selectedEntry;
    if (dismissedUrlCard || !urlCardId) return null;
    const foundRanger = rankedRangers.find((r) => r.id === urlCardId);
    if (foundRanger) {
      return {
        kind: "ranger",
        item: foundRanger,
        rank: foundRanger.rank,
      };
    }
    const foundBuira = rankedBuiras.find((b) => b.id === urlCardId);
    if (foundBuira) {
      return {
        kind: "buira",
        item: foundBuira,
        rank: foundBuira.rank,
      };
    }
    return null;
  }, [selectedEntry, dismissedUrlCard, urlCardId, rankedRangers, rankedBuiras]);

  const selectedEntryLogs = useMemo(() => {
    if (!effectiveSelectedEntry) return [];
    return data.logs.filter((l) => l.rangerId === effectiveSelectedEntry.item.id);
  }, [effectiveSelectedEntry, data.logs]);

  useEffect(() => {
    if (!effectiveSelectedEntry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedEntry(null);
        setDismissedUrlCard(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [effectiveSelectedEntry]);

  const leadingBuira = rankedBuiras[0] ?? null;

  const totalClubPoints = useMemo(
    () => data.rangers.reduce((sum, r) => sum + r.points, 0),
    [data.rangers]
  );

  const handleSelectMember = useCallback(
    (kind: "ranger" | "buira", id: string) => {
      if (kind === "ranger") {
        const found = rankedRangers.find((r) => r.id === id);
        if (found) setSelectedEntry({ kind: "ranger", item: found, rank: found.rank });
      } else {
        const found = rankedBuiras.find((b) => b.id === id);
        if (found) setSelectedEntry({ kind: "buira", item: found, rank: found.rank });
      }
    },
    [rankedRangers, rankedBuiras]
  );

  const activeLut = useMemo(
    () => LUT_PRESETS.find((l) => l.id === lut) ?? LUT_PRESETS[0],
    [lut]
  );

  const activeAccent = useMemo(
    () => ACCENT_PRESETS.find((a) => a.id === accent) ?? ACCENT_PRESETS[0],
    [accent]
  );

  const effectiveDensity: DensityMode =
    studio.density === "compact" ? "compact" : density;

  const paletteActions = useMemo<PaletteAction[]>(
    () => [
      {
        id: "open-replay",
        label: "Rewind the Month: Chronological Race Replay",
        category: "Crazy Arena",
        onRun: () => setReplayOpen(true),
      },
      {
        id: "open-bracket",
        label: "Open Pixels Knockout Tournament Bracket",
        category: "Crazy Arena",
        onRun: () => setBracketOpen(true),
      },
      {
        id: "open-exposure-lab",
        label: "Launch DSLR Manual Exposure Triangle Lab",
        category: "Crazy Arena",
        onRun: () => setExposureLabOpen(true),
      },
      {
        id: "open-bounties",
        label: "Open Steal-#1 Quest & Bounty Board",
        category: "Crazy Arena",
        onRun: () => setBountyOpen(true),
      },
      {
        id: "open-studio-analytics",
        label: "Open Studio: Analytics (Wing War & 28d Heatmap)",
        category: "Studio (50)",
        onRun: () => {
          setStudioTab("analytics");
          setStudioOpen(true);
        },
      },
      {
        id: "open-studio-games",
        label: "Open Studio: Arcade (Trivia, Shutter Meter, Pixel Art)",
        category: "Studio (50)",
        onRun: () => {
          setStudioTab("games");
          setStudioOpen(true);
        },
      },
      {
        id: "open-studio-tools",
        label: "Open Studio: Tools (QR, Simulator, Exports, LUTs)",
        category: "Studio (50)",
        onRun: () => {
          setStudioTab("tools");
          setStudioOpen(true);
        },
      },
      {
        id: "open-studio-directory",
        label: "Browse All 50 Studio Features",
        category: "Studio (50)",
        onRun: () => {
          setStudioTab("directory");
          setStudioOpen(true);
        },
      },
      {
        id: "toggle-viewfinder",
        label: viewfinder ? "Disable DSLR Viewfinder HUD" : "Enable DSLR Viewfinder HUD",
        category: "Camera FX",
        onRun: () => setViewfinder((v) => !v),
      },
      {
        id: "open-kiosk",
        label: "Launch Fullscreen Projector / Kiosk Mode",
        category: "Display",
        onRun: () => setKioskOpen(true),
      },
      {
        id: "open-tv",
        label: "Launch TV Stage Mode",
        category: "Display",
        onRun: () => setTvOpen(true),
      },
      {
        id: "open-simulator",
        label: "Open What-If Rank Simulator",
        category: "Tools",
        onRun: () => setSimulatorOpen(true),
      },
      {
        id: "open-wrapped",
        label: "Open Pixels Wrapped Highlights",
        category: "Highlights",
        onRun: () => setWrappedOpen(true),
      },
      {
        id: "toggle-duel",
        label: "Toggle Head-to-Head Ranger Duel",
        category: "Leaderboard",
        onRun: () => {
          setCompareOpen((prev) => !prev);
          document.getElementById("standings")?.scrollIntoView({ behavior: "smooth" });
        },
      },
      {
        id: "celebrate",
        label: "Fire Shutter Confetti Cannon",
        category: "FX",
        onRun: triggerCelebrate,
      },
      {
        id: "refresh-live",
        label: "Sync Live Points from Admin Portal",
        category: "Sync",
        onRun: () => void refreshLeaderboard(true),
      },
    ],
    [viewfinder, triggerCelebrate, refreshLeaderboard]
  );

  const podiumSlots = useMemo(() => {
    if (topThree.length === 0) return [];
    if (topThree.length === 1) return [topThree[0]];
    if (topThree.length === 2) return [topThree[1], topThree[0]];
    return [topThree[1], topThree[0], topThree[2]];
  }, [topThree]);

  function handleStepCard(direction: -1 | 1) {
    if (!effectiveSelectedEntry) return;
    if (effectiveSelectedEntry.kind === "ranger" && rankedRangers.length > 0) {
      const idx = rankedRangers.findIndex(
        (r) => r.id === effectiveSelectedEntry.item.id
      );
      if (idx === -1) return;
      const nextIdx =
        (idx + direction + rankedRangers.length) % rankedRangers.length;
      const next = rankedRangers[nextIdx];
      setSelectedEntry({ kind: "ranger", item: next, rank: next.rank });
    } else if (
      effectiveSelectedEntry.kind === "buira" &&
      rankedBuiras.length > 0
    ) {
      const idx = rankedBuiras.findIndex(
        (b) => b.id === effectiveSelectedEntry.item.id
      );
      if (idx === -1) return;
      const nextIdx =
        (idx + direction + rankedBuiras.length) % rankedBuiras.length;
      const next = rankedBuiras[nextIdx];
      setSelectedEntry({ kind: "buira", item: next, rank: next.rank });
    }
  }

  async function handleCopyHex(hex: string) {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      setTimeout(() => setCopiedHex(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <DesignAtmosphere />
      <SectionTimelineRail />
      <div
        className={`flex-1 transition-[filter] duration-300 ${
          highContrast ? "contrast-125 saturate-110" : ""
        }`}
        style={{
          filter:
            activeLut.filter !== "none" ? activeLut.filter : undefined,
        }}
      >
        {/* Passionfroot-inspired Starry Twilight-to-Sunset Hero + Torn Paper Zine Edge */}
        <section id="hero-spotlight" className="px-3 pt-3 sm:px-6 sm:pt-4">
          <div className="passion-hero-bg relative mx-auto max-w-6xl overflow-hidden rounded-3xl px-4 pb-12 pt-8 text-white shadow-[0_20px_50px_rgba(22,19,43,0.18)] sm:px-10 md:pb-20 md:pt-16">
            <div className="grid grid-cols-1 items-center gap-7 sm:gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <div className="inline-flex items-center gap-2.5">
                    <Image
                      src="/images/pixels-mark-white.png"
                      alt="Pixels Club emblem"
                      width={22}
                      height={22}
                      className="h-[22px] w-[22px] object-contain"
                      priority
                    />
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FBC59F] sm:text-xs sm:tracking-[0.18em]">
                      NIT Agartala - The Photo-Graphics Club
                    </p>
                  </div>
                  <LiveCycleClock cycleTitle={data.config.cycleTitle} />
                </div>
                <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-[-0.025em] text-white sm:text-5xl lg:text-6xl">
                  Ranger of the Month
                </h1>
                <p className="mt-3 max-w-[50ch] text-sm leading-relaxed text-[#E7E1F2] sm:mt-4 sm:text-lg">
                  {data.config.subtitle}
                </p>

                <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-7 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
                  <a
                    href="#standings"
                    className="pixels-zine-tag inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap bg-[#FA7B0B] px-4 text-xs font-bold text-white shadow-md sm:px-5 sm:text-sm"
                  >
                    <Trophy size={16} weight="bold" className="shrink-0 text-white" />
                    <span>Explore Standings</span>
                  </a>
                  <a
                    href="#buira"
                    className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/30 bg-white/15 px-4 text-xs font-semibold text-white backdrop-blur-md transition-[transform,background-color] duration-150 ease-out hover:bg-white/20 active:scale-[0.97] sm:px-5 sm:text-sm"
                  >
                    <Medal size={16} weight="bold" className="shrink-0" />
                    <span>Buira of the Month</span>
                  </a>
                </div>

                {/* Crazy Features Quick-Launch Rail (1-row horizontal swipe on mobile) */}
                <div className="no-scrollbar -mx-1 mt-4 flex items-center gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                  <button
                    type="button"
                    onClick={() => setWrappedOpen(true)}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/25 bg-white/10 px-3.5 font-mono text-xs font-semibold text-[#FBC59F] backdrop-blur-md transition-colors hover:bg-white/20 sm:h-8 sm:px-3"
                  >
                    <Sparkle size={13} weight="fill" />
                    <span>Pixels Wrapped</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimulatorOpen(true)}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/25 bg-white/10 px-3.5 font-mono text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20 sm:h-8 sm:px-3"
                  >
                    <Sliders size={13} weight="bold" />
                    <span>Rank Simulator</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTvOpen(true)}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/25 bg-white/10 px-3.5 font-mono text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20 sm:h-8 sm:px-3"
                  >
                    <MonitorPlay size={13} weight="bold" />
                    <span>TV Stage</span>
                  </button>
                  <button
                    type="button"
                    onClick={triggerCelebrate}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/25 bg-white/10 px-3.5 font-mono text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20 sm:h-8 sm:px-3"
                  >
                    <Crown size={13} weight="fill" className="text-[#FBC59F]" />
                    <span>Celebrate #1</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReplayOpen(true)}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/25 bg-white/10 px-3.5 font-mono text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20 sm:h-8 sm:px-3"
                  >
                    <ClockCounterClockwise size={13} weight="bold" className="text-[#FBC59F]" />
                    <span>Rewind Month</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBracketOpen(true)}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/25 bg-white/10 px-3.5 font-mono text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20 sm:h-8 sm:px-3"
                  >
                    <Sword size={13} weight="bold" className="text-[#C9C2FF]" />
                    <span>Knockout Bracket</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExposureLabOpen(true)}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/25 bg-white/10 px-3.5 font-mono text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20 sm:h-8 sm:px-3"
                  >
                    <Aperture size={13} weight="bold" className="text-emerald-300" />
                    <span>Exposure Lab</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBountyOpen(true)}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/25 bg-white/10 px-3.5 font-mono text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20 sm:h-8 sm:px-3"
                  >
                    <Target size={13} weight="bold" className="text-[#F27A5E]" />
                    <span>Bounty Board</span>
                  </button>
                </div>
              </div>

              {/* Floating White Spotlight Card (Passionfroot signature + DSLR Viewfinder Reticles + Zine Cutout) */}
              <div className="relative lg:col-span-5">
                {currentLeader ? (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedEntry({
                        kind: "ranger",
                        item: currentLeader,
                        rank: 1,
                      })
                    }
                    className="group relative w-full rounded-2xl border border-[#EAE3D8] bg-white p-5 text-left text-[#1F1D1A] shadow-[0_20px_44px_rgba(18,16,36,0.3)] transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.99] dark:border-white/15 dark:bg-[#1E1B2C] dark:text-[#F8F5EF] sm:p-6"
                  >
                    <JaggedCutoutOutline tone="white" />
                    {/* Viewfinder Corner Reticles */}
                    <span className="pointer-events-none absolute left-2.5 top-2.5 h-3 w-3 border-l-2 border-t-2 border-[#E55B3C]/40 transition-all group-hover:left-2 group-hover:top-2 group-hover:border-[#E55B3C]" />
                    <span className="pointer-events-none absolute right-2.5 top-2.5 h-3 w-3 border-r-2 border-t-2 border-[#E55B3C]/40 transition-all group-hover:right-2 group-hover:top-2 group-hover:border-[#E55B3C]" />
                    <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-3 w-3 border-b-2 border-l-2 border-[#E55B3C]/40 transition-all group-hover:bottom-2 group-hover:left-2 group-hover:border-[#E55B3C]" />
                    <span className="pointer-events-none absolute bottom-2.5 right-2.5 h-3 w-3 border-b-2 border-r-2 border-[#E55B3C]/40 transition-all group-hover:bottom-2 group-hover:right-2 group-hover:border-[#E55B3C]" />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#FFEBE4] px-3 py-1 font-mono text-[11px] font-semibold text-[#C94426] dark:bg-[#E55B3C]/20 dark:text-[#F7967D] sm:text-xs">
                        <Crown size={13} weight="fill" />
                        <span>Current #1 Ranger</span>
                      </span>
                      <span className="whitespace-nowrap font-mono text-[11px] font-medium text-[#7C756B] dark:text-[#9890A6] sm:text-xs">
                        {data.config.cycleTitle}
                      </span>
                    </div>

                    <div className="mt-5 flex items-center gap-4">
                      <div className="relative">
                        <span
                          aria-hidden="true"
                          className="pixels-orbit-spin pointer-events-none absolute -inset-1.5 rounded-full border border-dashed border-[#E55B3C]/55"
                        />
                        <RangerAvatar
                          name={currentLeader.name}
                          avatarUrl={currentLeader.avatarUrl}
                          size="lg"
                          tone="coral"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
                          {currentLeader.name}
                        </h2>
                        <p className="mt-0.5 text-sm font-medium text-[#615A52] dark:text-[#B8B0C4]">
                          {currentLeader.wing}
                          {currentLeader.batch
                            ? ` - Batch ${currentLeader.batch}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 flex items-end justify-between border-t border-[#EFE9DF] pt-4 dark:border-white/10">
                      <div>
                        <p className="font-mono text-[11px] text-[#7C756B] dark:text-[#9890A6]">
                          Total Score
                        </p>
                        <p className="mt-0.5 font-mono text-3xl font-bold tabular-nums text-[#E55B3C] dark:text-[#F27A5E]">
                          {currentLeader.points}
                          <span className="ml-1.5 text-xs font-semibold text-[#7C756B] dark:text-[#9890A6]">
                            pts
                          </span>
                        </p>
                      </div>
                      {leaderRecentLog ? (
                        <span className="rounded-lg bg-[#EAF7EF] px-2.5 py-1 font-mono text-xs font-semibold text-[#1D7A46] dark:bg-emerald-500/15 dark:text-emerald-300">
                          {leaderRecentLog.delta >= 0 ? "+" : ""}
                          {leaderRecentLog.delta} pts latest
                        </span>
                      ) : null}
                    </div>
                  </button>
                ) : (
                  <div className="rounded-2xl border border-white/25 bg-white/95 p-7 text-center text-[#1F1D1A] shadow-xl dark:bg-[#1E1B2C]/95 dark:text-[#F8F5EF]">
                    <Sparkle
                      size={28}
                      weight="duotone"
                      className="mx-auto text-[#E55B3C]"
                    />
                    <h2 className="mt-3 font-[family-name:var(--font-display)] text-xl font-semibold">
                      Ready for {data.config.cycleTitle}
                    </h2>
                    <p className="mt-1.5 text-sm text-[#615A52] dark:text-[#B8B0C4]">
                      Add Pixels Club Rangers in the Admin Portal to start the
                      monthly race.
                    </p>
                  </div>
                )}
              </div>
            </div>
            {/* Torn-Paper Edge Transition */}
            <TornPaperEdge className="absolute bottom-0 left-0 right-0 text-[#FDFBF7] dark:text-[#12101A]" />
          </div>
        </section>

        {/* Warm Cream KPI Strip */}
        <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <MetricTile label="Active Cycle" value={data.config.cycleTitle} />
            <MetricTile
              label="Active Rangers"
              value={String(data.rangers.length)}
              mono
            />
            <MetricTile
              label="Club Points"
              value={`${totalClubPoints} pts`}
              mono
            />
            <MetricTile
              label="Buira Leader"
              value={leadingBuira ? leadingBuira.name.split(" ")[0] : "Open"}
            />
          </div>

          {/* Live Pulse Ticker */}
          {data.logs.length > 0 ? (
            <div className="pixels-marquee-wrap mt-4 overflow-hidden rounded-2xl border border-[#EAE3D8] bg-white py-2.5 shadow-sm dark:border-white/10 dark:bg-[#1E1B2C]">
              <div className="pixels-marquee-track items-center gap-8 px-4">
                {[...data.logs.slice(0, 8), ...data.logs.slice(0, 8)].map(
                  (log, idx) => (
                    <span
                      key={`${log.id}-${idx}`}
                      className="inline-flex shrink-0 items-center gap-2 text-xs text-[#4A453E] dark:text-[#D4CEC4]"
                    >
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF7EF] px-2 py-0.5 font-mono text-[11px] font-bold text-[#1D7A46] dark:bg-emerald-500/15 dark:text-emerald-300">
                        <Lightning size={10} weight="fill" />
                        {log.delta >= 0 ? `+${log.delta}` : log.delta}
                      </span>
                      <span className="font-bold text-[#1F1D1A] dark:text-white">
                        {log.rangerName}
                      </span>
                      <span className="text-[#7C756B] dark:text-[#9890A6]">
                        · {log.reason}
                      </span>
                    </span>
                  )
                )}
              </div>
            </div>
          ) : null}
        </section>

        {/* Inter-Wing Championship War */}
        <WingWarSection
          rangers={data.rangers}
          selectedWing={selectedWing}
          onSelectWing={setSelectedWing}
        />

        {/* Top 3 Podium */}
        {topThree.length > 0 ? (
          <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-3xl">
                  Top Podium
                </h2>
                <p className="mt-1 text-sm text-[#615A52] dark:text-[#B8B0C4]">
                  Leading Pixels Rangers for {data.config.cycleTitle}.
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 items-end gap-4 md:grid-cols-3">
              {podiumSlots.map((ranger) => {
                const isFirst = ranger.rank === 1;
                const gap = leaderPoints - ranger.points;
                const pastelBg =
                  ranger.rank === 1
                    ? "bg-gradient-to-b from-[#FFF1E8] to-white dark:from-[#2C2029] dark:to-[#1E1B2C] border-[#F4C4AD] dark:border-[#E55B3C]/40"
                    : ranger.rank === 2
                      ? "bg-gradient-to-b from-[#F1EFFF] to-white dark:from-[#242138] dark:to-[#1E1B2C] border-[#DEDAF7] dark:border-white/10"
                      : "bg-gradient-to-b from-[#E9F6FF] to-white dark:from-[#1E2938] dark:to-[#1E1B2C] border-[#D3E8F8] dark:border-white/10";
                const tone =
                  ranger.rank === 1
                    ? "coral"
                    : ranger.rank === 2
                      ? "lavender"
                      : "sky";

                return (
                  <motion.button
                    key={ranger.id}
                    type="button"
                    layout={!shouldReduceMotion}
                    transition={SPRING_TRANSITION}
                    onClick={() =>
                      setSelectedEntry({
                        kind: "ranger",
                        item: ranger,
                        rank: ranger.rank,
                      })
                    }
                    className={`passion-card-shadow pixels-shimmer flex w-full flex-col justify-between rounded-2xl border p-6 text-left transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.985] ${pastelBg} ${
                      isFirst
                        ? "order-first md:order-none md:min-h-[246px]"
                        : "md:min-h-[214px]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 font-mono text-xs font-bold ${
                          isFirst
                            ? "bg-[#E55B3C] text-white"
                            : "bg-white/90 text-[#4A453E] ring-1 ring-[#E4DDD2] dark:bg-white/10 dark:text-[#E7E1F2] dark:ring-white/10"
                        }`}
                      >
                        {isFirst ? <Crown size={13} weight="fill" /> : null}
                        <span>Rank #{ranger.rank}</span>
                      </span>
                      <span className="font-mono text-xs text-[#615A52] dark:text-[#9890A6]">
                        {ranger.wing}
                      </span>
                    </div>

                    <div className="mt-5 flex items-center gap-3.5">
                      <RangerAvatar
                        name={ranger.name}
                        avatarUrl={ranger.avatarUrl}
                        size="md"
                        tone={tone}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-[family-name:var(--font-display)] text-lg font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
                          {ranger.name}
                        </p>
                        <p className="text-xs text-[#7C756B] dark:text-[#9890A6]">
                          {ranger.batch
                            ? `Batch ${ranger.batch}`
                            : "Pixels Member"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 flex items-baseline justify-between border-t border-[#EFE9DF] pt-4 dark:border-white/10">
                      <span
                        className={`font-mono text-2xl font-bold tabular-nums ${
                          isFirst
                            ? "text-[#E55B3C] dark:text-[#F27A5E]"
                            : "text-[#1F1D1A] dark:text-[#F8F5EF]"
                        }`}
                      >
                        {ranger.points} pts
                      </span>
                      <span className="font-mono text-xs text-[#7C756B] dark:text-[#9890A6]">
                        {isFirst ? "Leading" : `-${gap} from #1`}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* 35mm Polaroid Contact Sheet & EV Meter */}
        <PixelsContactSheet
          cycleTitle={data.config.cycleTitle}
          rangers={rankedRangers}
          buiras={rankedBuiras}
          totalClubPoints={totalClubPoints}
          onSelectEntry={(entry) => setSelectedEntry(entry)}
        />

        {/* Top 5 Points Race Chart */}
        <RaceTrajectoryChart rangers={rankedRangers} logs={data.logs} />

        {/* Full Standings Card Container (Passionfroot Analytics Table style) */}
        <section id="standings" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="passion-card-shadow rounded-3xl border border-[#EAE3D8] bg-white p-5 dark:border-white/10 dark:bg-[#1E1B2C] sm:p-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-3xl">
                  Full Leaderboard
                </h2>
                <p className="mt-1 text-sm text-[#615A52] dark:text-[#B8B0C4]">
                  Click any Ranger to inspect their recent point awards and
                  contributions.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE3D8] bg-[#FAF7F2] px-3 py-1 font-mono text-xs text-[#615A52] dark:border-white/10 dark:bg-[#262238] dark:text-[#B8B0C4]">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#249A58] opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#249A58]" />
                  </span>
                  <span suppressHydrationWarning>
                    Synced {formatRelativeTime(lastSyncedAt)}
                  </span>
                </span>
                {rankedRangers.length >= 2 ? (
                  <button
                    type="button"
                    onClick={() => setCompareOpen((prev) => !prev)}
                    className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 font-mono text-xs font-semibold transition-[transform,background-color,color] duration-150 ease-out active:scale-[0.97] ${
                      compareOpen
                        ? "bg-[#E55B3C] text-white"
                        : "border border-[#E4DDD2] bg-white text-[#4A453E] hover:border-[#C9BFAF] hover:text-[#1F1D1A] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4]"
                    }`}
                  >
                    <ArrowsLeftRight size={13} weight="bold" />
                    <span>{compareOpen ? "Hide Duel" : "Compare Two"}</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => void refreshLeaderboard(true)}
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E4DDD2] bg-white px-3.5 font-mono text-xs font-semibold text-[#4A453E] transition-[transform,border-color] duration-150 ease-out hover:border-[#C9BFAF] hover:text-[#1F1D1A] active:scale-[0.97] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4] dark:hover:text-white"
                >
                  <ArrowsClockwise
                    size={13}
                    weight="bold"
                    className={isRefreshing ? "animate-spin" : ""}
                  />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            {compareOpen && rankedRangers.length >= 2 ? (
              <VersusComparePanel
                rangers={rankedRangers}
                logs={data.logs}
                onClose={() => setCompareOpen(false)}
              />
            ) : null}

            <div className="mt-5 flex flex-col gap-3 sm:mt-6">
              <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative w-full lg:max-w-sm">
                  <MagnifyingGlass
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7C756B] dark:text-[#9890A6]"
                  />
                  <input
                    id="standings-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, wing, or batch..."
                    aria-label="Search Rangers"
                    className="h-10 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] pl-10 pr-4 text-sm text-[#1F1D1A] placeholder:text-[#7C756B] focus:border-[#E55B3C] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#151221] dark:text-[#F8F5EF] dark:placeholder:text-[#9890A6]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-1.5">
                  <label className="sr-only" htmlFor="standings-sort-select">
                    Sort Rangers
                  </label>
                  <select
                    id="standings-sort-select"
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    className="h-10 w-full rounded-full border border-[#E6DFD3] bg-[#FAF7F2] px-3 font-mono text-xs font-semibold text-[#1F1D1A] focus:border-[#E55B3C] focus:outline-none dark:border-white/10 dark:bg-[#262238] dark:text-[#F8F5EF] sm:h-9 sm:w-auto"
                  >
                    <option value="points">Sort: Points</option>
                    <option value="momentum">Sort: 7d Momentum</option>
                    <option value="efficiency">Sort: Avg / Award</option>
                    <option value="recent">Sort: Recent Update</option>
                    <option value="name">Sort: A-Z Name</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => setPinnedOnly((p) => !p)}
                    className={`inline-flex h-10 w-full items-center justify-center gap-1 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-colors sm:h-9 sm:w-auto ${
                      pinnedOnly
                        ? "bg-[#E55B3C] text-white"
                        : "border border-[#E6DFD3] bg-[#FAF7F2] text-[#4A453E] hover:border-[#CFC5B6] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4]"
                    }`}
                  >
                    <Star size={13} weight={pinnedOnly ? "fill" : "bold"} />
                    <span>Pinned ({pinnedIds.length})</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
                  {wings.map((wing) => {
                    const active = selectedWing === wing;
                    return (
                      <button
                        key={wing}
                        type="button"
                        onClick={() => setSelectedWing(wing)}
                        className={`h-9 shrink-0 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition-[transform,background-color,color] duration-150 ease-out active:scale-[0.97] sm:h-8 sm:px-3 ${
                          active
                            ? "bg-[#1F1D1A] text-white dark:bg-[#E55B3C]"
                            : "border border-[#E6DFD3] bg-[#FAF7F2] text-[#4A453E] hover:border-[#CFC5B6] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4]"
                        }`}
                      >
                        {wing}
                      </button>
                    );
                  })}
                </div>

                {batches.length > 1 ? (
                  <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
                    {batches.map((batch) => {
                      const active = selectedBatch === batch;
                      return (
                        <button
                          key={batch}
                          type="button"
                          onClick={() => setSelectedBatch(batch)}
                          className={`h-9 shrink-0 whitespace-nowrap rounded-full px-3 font-mono text-[11px] font-semibold transition-colors sm:h-7 sm:px-2.5 ${
                            active
                              ? "bg-[#4B3FA3] text-white"
                              : "border border-[#E6DFD3] bg-white text-[#615A52] hover:border-[#CFC5B6] dark:border-white/10 dark:bg-[#151221] dark:text-[#B8B0C4]"
                          }`}
                        >
                          {batch === "All" ? "All Batches" : `Batch ${batch}`}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              {filteredRangers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#DFD7CA] bg-[#FAF7F2] p-10 text-center dark:border-white/10 dark:bg-[#151221]">
                  <Camera
                    size={30}
                    weight="duotone"
                    className="mx-auto text-[#E55B3C]"
                  />
                  <p className="mt-2 font-[family-name:var(--font-display)] text-base font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
                    Out of Focus - No matching Rangers found
                  </p>
                  <p className="mt-1 text-sm text-[#615A52] dark:text-[#B8B0C4]">
                    Try another search query or reset the active filters.
                  </p>
                  {searchQuery ||
                  selectedWing !== "All" ||
                  selectedBatch !== "All" ||
                  pinnedOnly ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setSelectedWing("All");
                        setSelectedBatch("All");
                        setPinnedOnly(false);
                      }}
                      className="mt-4 inline-flex h-9 items-center rounded-xl bg-[#1F1D1A] px-4 font-mono text-xs font-bold text-white dark:bg-[#E55B3C]"
                    >
                      Clear Filters
                    </button>
                  ) : null}
                </div>
              ) : (
                filteredRangers.map((ranger) => {
                  const isFirst = ranger.rank === 1;
                  const cheersCount = (data.cheers ?? {})[ranger.id] ?? 0;
                  const wingMeta = getWingVisualMeta(ranger.wing);
                  const momentum7d = getMomentumPoints(ranger.id, data.logs, 7);
                  const avgAward = getEfficiencyAvg(
                    ranger.id,
                    ranger.points,
                    data.logs
                  );
                  const milestones = getEarnedMilestones(ranger.points);
                  const topMilestone = milestones[milestones.length - 1];
                  const prevRanger =
                    ranger.rank > 1 ? rankedRangers[ranger.rank - 2] : null;
                  const gapToPrev = prevRanger
                    ? Math.max(0, prevRanger.points - ranger.points)
                    : 0;
                  const isPinned = pinnedIds.includes(ranger.id);
                  const badges = computeEntryBadges({
                    id: ranger.id,
                    rank: ranger.rank,
                    points: ranger.points,
                    updatedAt: ranger.updatedAt,
                    logs: data.logs,
                    cheersCount,
                    kind: "ranger",
                  }).slice(0, 2);

                  return (
                    <div
                      key={ranger.id}
                      className={`flex w-full flex-col gap-2.5 rounded-2xl border border-l-4 transition-[border-color,background-color,opacity] duration-150 ease-out sm:flex-row sm:items-center sm:justify-between sm:gap-2 sm:px-4 ${
                        wingMeta.borderLeft
                      } ${
                        effectiveDensity === "compact"
                          ? "px-3 py-2 sm:py-1.5"
                          : effectiveDensity === "showcase"
                            ? "px-3.5 py-3.5 sm:px-4 sm:py-4"
                            : "px-3 py-3 sm:py-2.5"
                      } ${
                        spotlightFocus && ranger.rank > 3
                          ? "opacity-45 hover:opacity-100"
                          : ""
                      } ${
                        isFirst
                          ? "border-[#E55B3C]/40 bg-[#271F2C] hover:border-[#E55B3C]/65 hover:bg-[#2F2435]"
                          : "border-white/10 bg-[#171424] hover:border-white/20 hover:bg-[#1E1B2C]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedEntry({
                            kind: "ranger",
                            item: ranger,
                            rank: ranger.rank,
                          })
                        }
                        className="flex w-full min-w-0 flex-1 items-center justify-between gap-2.5 py-0.5 text-left focus:outline-none sm:gap-3 sm:py-1"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-4">
                          <span
                            className={`inline-flex h-8 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold tabular-nums sm:w-10 ${
                              isFirst
                                ? "text-white"
                                : ranger.rank <= 3
                                  ? "bg-[#EFEAFD] text-[#4B3FA3] dark:bg-[#2D274A] dark:text-[#C9C2FF]"
                                  : "bg-[#EFE9DF] text-[#615A52] dark:bg-white/10 dark:text-[#B8B0C4]"
                            }`}
                            style={
                              isFirst
                                ? { backgroundColor: activeAccent.primary }
                                : undefined
                            }
                          >
                            #{ranger.rank}
                          </span>

                          <RangerAvatar
                            name={ranger.name}
                            avatarUrl={ranger.avatarUrl}
                            size="sm"
                            tone={isFirst ? "coral" : "neutral"}
                          />

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-[15px] font-bold text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-base">
                                {ranger.name}
                              </p>
                              {topMilestone ? (
                                <span className="hidden rounded-full bg-[#EFEAFD] px-2 py-0.5 font-mono text-[10px] font-bold text-[#4B3FA3] dark:bg-[#2D274A] dark:text-[#C9C2FF] sm:inline-flex">
                                  {topMilestone.code}
                                </span>
                              ) : null}
                              {momentum7d > 0 ? (
                                <span
                                  suppressHydrationWarning
                                  className="hidden rounded-full bg-[#EAF7EF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#1D7A46] dark:bg-emerald-500/15 dark:text-emerald-300 md:inline-flex"
                                >
                                  +{momentum7d} 7d
                                </span>
                              ) : null}
                              {badges.map((badge) => (
                                <span
                                  key={badge.id}
                                  title={badge.description}
                                  className="hidden rounded-full border border-[#E6DFD3] bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#615A52] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4] lg:inline-flex"
                                >
                                  {badge.label}
                                </span>
                              ))}
                            </div>
                            <p className="truncate text-xs text-[#615A52] dark:text-[#B8B0C4]">
                              {ranger.wing}
                              {ranger.batch ? ` - Batch ${ranger.batch}` : ""}
                              {prevRanger && gapToPrev > 0
                                ? ` · ${gapToPrev} pts to #${prevRanger.rank}`
                                : ""}
                              {sortMode === "efficiency" ||
                              effectiveDensity === "showcase"
                                ? ` · Avg ${avgAward}/award`
                                : ""}
                              {studio.showExif ? (
                                <span className="ml-2 hidden font-mono text-[10px] text-[#7C756B] dark:text-[#9890A6] lg:inline">
                                  · {wingMeta.exifTag}
                                </span>
                              ) : null}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          <span
                            suppressHydrationWarning
                            className="hidden font-mono text-xs text-[#7C756B] dark:text-[#9890A6] md:inline"
                          >
                            {formatRelativeTime(ranger.updatedAt)}
                          </span>
                          <span
                            className={`text-right font-mono text-base font-bold tabular-nums sm:min-w-[74px] sm:text-lg ${
                              isFirst
                                ? "text-[#E55B3C] dark:text-[#F27A5E]"
                                : "text-[#1F1D1A] dark:text-[#F8F5EF]"
                            }`}
                          >
                            {ranger.points}{" "}
                            <span className="text-xs font-medium text-[#7C756B] dark:text-[#9890A6]">
                              pts
                            </span>
                          </span>
                        </div>
                      </button>

                      <div className="flex items-center justify-between gap-2 pl-11 sm:shrink-0 sm:justify-end sm:pl-0">
                        <div className="flex flex-wrap items-center gap-1 sm:hidden">
                          {topMilestone ? (
                            <span className="rounded-full bg-[#2D274A] px-2 py-0.5 font-mono text-[10px] font-bold text-[#C9C2FF]">
                              {topMilestone.code}
                            </span>
                          ) : null}
                          {momentum7d > 0 ? (
                            <span
                              suppressHydrationWarning
                              className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300"
                            >
                              +{momentum7d} 7d
                            </span>
                          ) : null}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              togglePin(ranger.id);
                            }}
                            aria-label={
                              isPinned
                                ? `Unpin ${ranger.name}`
                                : `Pin ${ranger.name}`
                            }
                            className={`relative z-10 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors sm:h-8 sm:w-8 ${
                              isPinned
                                ? "border-[#E55B3C]/50 bg-[#FFEBE4] text-[#E55B3C] dark:bg-[#E55B3C]/20"
                                : "border-[#E6DFD3] bg-white text-[#7C756B] hover:text-[#1F1D1A] dark:border-white/10 dark:bg-[#262238] dark:text-[#9890A6]"
                            }`}
                          >
                            <Star size={14} weight={isPinned ? "fill" : "bold"} />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleCheer(ranger.id);
                            }}
                            aria-label={`Cheer for ${ranger.name}`}
                            className="relative z-10 inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-[#E6DFD3] bg-white px-3 font-mono text-xs font-semibold text-[#615A52] transition-[transform,border-color,color] duration-150 ease-out hover:border-[#E55B3C]/60 hover:text-[#E55B3C] active:scale-[0.94] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4] sm:h-8 sm:px-2.5"
                          >
                            <Heart
                              size={14}
                              weight={cheersCount > 0 ? "fill" : "bold"}
                              className={cheersCount > 0 ? "text-[#E55B3C]" : ""}
                            />
                            <span className="tabular-nums">{cheersCount}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* Buira of the Month Section (Tactile Zine Paper Backdrop) */}
        <section
          id="buira"
          className="pixels-paper-surface relative border-t border-[#EAE3D8] pb-16 pt-12 dark:border-white/10"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-3xl">
                Buira of the Month
              </h2>
              <p className="mt-1.5 max-w-[58ch] text-sm text-[#615A52] dark:text-[#B8B0C4]">
                {data.config.buiraSubtitle ??
                  "Celebrating the legendary seniors, tireless veterans, and iconic Pixels moments of the month."}
              </p>
            </div>

            {rankedBuiras.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-[#DFD7CA] bg-white p-8 text-center dark:border-white/10 dark:bg-[#1E1B2C]">
                <Medal
                  size={28}
                  weight="duotone"
                  className="mx-auto text-[#E55B3C]"
                />
                <p className="mt-2 font-[family-name:var(--font-display)] text-base font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
                  No Buira nominees added yet
                </p>
                <p className="mt-1 text-sm text-[#615A52] dark:text-[#B8B0C4]">
                  Add Buira of the Month entries and points from the Admin
                  Portal.
                </p>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                {leadingBuira ? (
                  <motion.button
                    type="button"
                    layout={!shouldReduceMotion}
                    transition={SPRING_TRANSITION}
                    onClick={() =>
                      setSelectedEntry({
                        kind: "buira",
                        item: leadingBuira,
                        rank: 1,
                      })
                    }
                    className="passion-card-shadow relative flex w-full flex-col justify-between rounded-3xl border border-[#E7DFF7] bg-gradient-to-br from-[#F3EEFF] via-white to-[#FFF4EC] p-6 text-left transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.99] dark:border-white/10 dark:from-[#26203B] dark:via-[#1E1B2C] dark:to-[#291F2B] lg:col-span-5"
                  >
                    <JaggedCutoutOutline tone="coral" />
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1D1A] px-3 py-1 font-mono text-xs font-bold text-white dark:bg-[#E55B3C]">
                        <Medal size={13} weight="fill" />
                        <span>Buira #1</span>
                      </span>
                      <span className="font-mono text-xs text-[#615A52] dark:text-[#9890A6]">
                        {data.config.cycleTitle}
                      </span>
                    </div>

                    <div className="mt-5 flex items-center gap-4">
                      <RangerAvatar
                        name={leadingBuira.name}
                        size="lg"
                        tone="lavender"
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#1F1D1A] dark:text-[#F8F5EF]">
                          {leadingBuira.name}
                        </h3>
                        <p className="mt-0.5 text-sm font-medium text-[#615A52] dark:text-[#B8B0C4]">
                          {leadingBuira.wing}
                          {leadingBuira.batch
                            ? ` - Batch ${leadingBuira.batch}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 rounded-xl border border-[#EAE3D8] bg-white/85 px-4 py-3 text-sm text-[#4A453E] dark:border-white/10 dark:bg-[#151221]/70 dark:text-[#D4CEC4]">
                      {leadingBuira.note}
                    </div>

                    <div className="mt-5 flex items-baseline justify-between border-t border-[#EAE3D8] pt-4 dark:border-white/10">
                      <span className="font-mono text-xs text-[#7C756B] dark:text-[#9890A6]">
                        Buira Score
                      </span>
                      <span className="font-mono text-2xl font-bold tabular-nums text-[#E55B3C] dark:text-[#F27A5E]">
                        {leadingBuira.points} pts
                      </span>
                    </div>
                  </motion.button>
                ) : null}

                <div className="space-y-2.5 lg:col-span-7">
                  {rankedBuiras.map((buira) => {
                    const isFirst = buira.rank === 1;
                    return (
                      <motion.button
                        key={buira.id}
                        type="button"
                        layout={!shouldReduceMotion}
                        transition={SPRING_TRANSITION}
                        onClick={() =>
                          setSelectedEntry({
                            kind: "buira",
                            item: buira,
                            rank: buira.rank,
                          })
                        }
                        className={`passion-card-shadow flex w-full items-center justify-between gap-4 rounded-2xl border bg-white px-4 py-4 text-left transition-[transform,border-color] duration-150 ease-out hover:border-[#CFC5B6] active:scale-[0.99] dark:bg-[#1E1B2C] sm:px-5 ${
                          isFirst
                            ? "border-[#E0D6F5] dark:border-[#E55B3C]/35"
                            : "border-[#EAE3D8] dark:border-white/10"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span
                            className={`inline-flex h-8 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold tabular-nums ${
                              isFirst
                                ? "bg-[#E55B3C] text-white"
                                : "bg-[#F3EFE8] text-[#4A453E] dark:bg-white/10 dark:text-[#D4CEC4]"
                            }`}
                          >
                            #{buira.rank}
                          </span>
                          <RangerAvatar
                            name={buira.name}
                            size="sm"
                            tone={isFirst ? "lavender" : "neutral"}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-base font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                              {buira.name}
                            </p>
                            <p className="truncate text-xs text-[#615A52] dark:text-[#B8B0C4]">
                              {buira.wing}
                              {buira.batch ? ` - Batch ${buira.batch}` : ""}
                              {buira.note ? ` - ${buira.note}` : ""}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 font-mono text-lg font-bold tabular-nums ${
                            isFirst
                              ? "text-[#E55B3C] dark:text-[#F27A5E]"
                              : "text-[#1F1D1A] dark:text-[#F8F5EF]"
                          }`}
                        >
                          {buira.points}{" "}
                          <span className="text-xs font-medium text-[#7C756B] dark:text-[#9890A6]">
                            pts
                          </span>
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Live Crowd Predictions & Club Superlatives */}
        <CrowdPredictionsSection
          rangers={rankedRangers}
          buiras={rankedBuiras}
          predictions={data.predictions ?? {}}
          onVote={handlePredictVote}
        />

        <SuperlativesSection
          rangers={rankedRangers}
          buiras={rankedBuiras}
          logs={data.logs}
          cheers={data.cheers ?? {}}
          predictions={data.predictions ?? {}}
        />

        {/* Recent Point Activity Feed */}
        <section id="activity" className="py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-3xl">
                  Recent Point Awards
                </h2>
                <p className="mt-1 text-sm text-[#615A52] dark:text-[#B8B0C4]">
                  Live updates recorded from the Pixels Admin Portal.
                </p>
              </div>

              {data.logs.length > 0 ? (
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                  <input
                    type="search"
                    value={activitySearch}
                    onChange={(e) => setActivitySearch(e.target.value)}
                    placeholder="Filter logs..."
                    aria-label="Filter point award logs"
                    className="h-10 w-full rounded-full border border-[#E4DDD2] bg-white px-3.5 text-xs text-[#1F1D1A] placeholder:text-[#7C756B] focus:border-[#E55B3C] focus:outline-none dark:border-white/10 dark:bg-[#1E1B2C] dark:text-[#F8F5EF] sm:h-9 sm:w-44"
                  />
                  <div className="inline-flex w-fit rounded-full border border-[#E4DDD2] bg-white p-0.5 dark:border-white/10 dark:bg-[#1E1B2C]">
                    {(["all", "ranger", "buira"] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setActivityCategory(cat)}
                        className={`h-8 rounded-full px-3.5 text-xs font-semibold capitalize ${
                          activityCategory === cat
                            ? "bg-[#1F1D1A] text-white dark:bg-[#E55B3C]"
                            : "text-[#615A52] dark:text-[#B8B0C4]"
                        }`}
                      >
                        {cat === "all"
                          ? "All"
                          : cat === "ranger"
                            ? "Rangers"
                            : "Buiras"}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            {filteredLogs.length === 0 ? (
              <p className="mt-6 text-sm text-[#7C756B] dark:text-[#9890A6]">
                {data.logs.length === 0
                  ? "No point updates logged yet for this cycle."
                  : "No logs match the selected category or search filter."}
              </p>
            ) : (
              <div className="mt-6 overflow-hidden rounded-3xl border border-[#2C273C] bg-[#161326] p-3 shadow-md">
                <div className="pixels-film-sprockets h-3 w-full rounded-sm opacity-75" />
                <div className="my-3 grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                  {(showAllLogs
                    ? filteredLogs.slice(0, 60)
                    : filteredLogs.slice(0, 6)
                  ).map((log, idx) => (
                    <div
                      key={log.id}
                      className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white p-5 dark:bg-[#1E1B2C]"
                    >
                      <div className="mb-2 flex items-center justify-between font-mono text-[10px] font-bold text-[#7C756B] dark:text-[#9890A6]">
                        <span>EXP {String(idx + 1).padStart(2, "0")}</span>
                        <span>35MM LOG</span>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-bold text-[#1F1D1A] dark:text-[#F8F5EF]">
                          {log.rangerName}
                        </p>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums ${
                            log.delta > 0
                              ? "bg-[#EAF7EF] text-[#1D7A46] dark:bg-emerald-500/15 dark:text-emerald-300"
                              : "bg-[#F3EFE8] text-[#4A453E] dark:bg-white/10 dark:text-[#D4CEC4]"
                          }`}
                        >
                          <Lightning size={11} weight="fill" />
                          <span>
                            {log.delta > 0 ? `+${log.delta}` : log.delta} pts
                          </span>
                        </span>
                      </div>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#4A453E] dark:text-[#D4CEC4]">
                        {log.reason}
                      </p>
                      <p
                        suppressHydrationWarning
                        className="mt-3 font-mono text-[11px] text-[#7C756B] dark:text-[#9890A6]"
                      >
                        {formatRelativeTime(log.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
                {filteredLogs.length > 6 ? (
                  <div className="mb-2 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setShowAllLogs((v) => !v)}
                      className="h-10 rounded-full border border-white/20 bg-white/10 px-5 font-mono text-xs font-semibold text-white hover:bg-white/20 sm:h-9"
                    >
                      {showAllLogs
                        ? "Collapse to Top 6"
                        : `Show All ${Math.min(60, filteredLogs.length)} Logs`}
                    </button>
                  </div>
                ) : null}
                <div className="pixels-film-sprockets h-3 w-full rounded-sm opacity-75" />
              </div>
            )}
          </div>
        </section>

        {/* Asymmetric Tilted Zine Poster Action Deck (End Speciesism inspired) */}
        <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <button
              type="button"
              onClick={() => setSimulatorOpen(true)}
              className="pixels-poster-tilt-left pixels-paper-surface relative rounded-3xl border-2 border-[#FA7B0B]/70 p-7 text-left shadow-lg"
            >
              <JaggedCutoutOutline tone="coral" />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FA7B0B] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-white">
                <Sliders size={13} weight="bold" />
                <span>Interactive Tool</span>
              </span>
              <h3 className="mt-4 font-[family-name:var(--font-display)] text-2xl font-bold uppercase tracking-tight text-[#1F1D1A] dark:text-white sm:text-3xl">
                Calculate Your Climb
              </h3>
              <p className="mt-2 text-sm text-[#4A453E] dark:text-[#D4CEC4]">
                Test mission bounties in the What-If Simulator and see exactly
                how many points it takes to claim #1.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTvOpen(true)}
              className="pixels-poster-tilt-right relative rounded-3xl border-2 border-[#1F1D1A] bg-[#16132B] p-7 text-left text-white shadow-lg dark:border-white/25"
            >
              <JaggedCutoutOutline tone="white" />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#FBC59F]">
                <MonitorPlay size={13} weight="bold" />
                <span>Club Room Broadcast</span>
              </span>
              <h3 className="mt-4 font-[family-name:var(--font-display)] text-2xl font-bold uppercase tracking-tight text-white sm:text-3xl">
                Launch Stage Mode
              </h3>
              <p className="mt-2 text-sm text-[#E7E1F2]">
                Project the auto-cycling 4-slide live leaderboard on the NIT
                Agartala club room TV or fest stage.
              </p>
            </button>
          </div>
        </section>

        {/* Passionfroot-inspired Dusk Atmospheric Footer */}
        <footer className="px-3 pb-3 sm:px-6">
          <div className="passion-footer-bg relative mx-auto max-w-6xl overflow-hidden rounded-3xl px-5 pb-24 pt-12 text-[#E7E1F2] sm:px-10 sm:pb-9">
            <TornPaperEdge
              flip
              className="absolute left-0 right-0 top-0 text-[#FDFBF7] dark:text-[#12101A]"
            />
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3.5">
                <Image
                  src="/images/pixels-mark-white.png"
                  alt="Pixels Club Logo"
                  width={36}
                  height={36}
                  className="h-9 w-9 shrink-0 object-contain"
                />
                <div>
                  <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">
                    Pixels Club, NIT Agartala
                  </p>
                  <p className="mt-0.5 text-xs text-[#C7BED8]">
                    The Photo-Graphics Club - {data.config.cycleTitle}
                  </p>
                </div>
              </div>
              <div className="flex flex-col items-start gap-2 sm:items-end">
                <p className="font-mono text-xs text-[#C7BED8]">
                  Live rankings synced from the Admin Portal
                </p>
                {/* Interactive Brand Palette Swatch Strip */}
                <div className="flex items-center gap-1.5">
                  <span className="mr-1 font-mono text-[10px] text-[#9890A6]">
                    {copiedHex ? `Copied ${copiedHex}` : "Palette:"}
                  </span>
                  {["#16132B", "#E55B3C", "#FBC59F", "#4B3FA3", "#FAF7F2"].map(
                    (hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => void handleCopyHex(hex)}
                        title={`Copy ${hex}`}
                        aria-label={`Copy brand hex ${hex}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/25 transition-transform hover:scale-125 sm:h-5 sm:w-5"
                        style={{ backgroundColor: hex }}
                      >
                        {copiedHex === hex ? (
                          <Check size={10} weight="bold" className="text-black" />
                        ) : null}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        </footer>

        {/* 3D Collector Card & Point Log Modal */}
        <CollectorCardModal
          key={effectiveSelectedEntry?.item.id ?? "closed"}
          entry={effectiveSelectedEntry}
          cycleTitle={data.config.cycleTitle}
          logs={selectedEntryLogs}
          soundEnabled={soundEnabled}
          cheersCount={
            effectiveSelectedEntry
              ? ((data.cheers ?? {})[effectiveSelectedEntry.item.id] ?? 0)
              : 0
          }
          onCheer={(id) => void handleCheer(id)}
          onPrevCard={() => handleStepCard(-1)}
          onNextCard={() => handleStepCard(1)}
          onClose={() => {
            setSelectedEntry(null);
            setDismissedUrlCard(true);
          }}
        />

        {/* Studio 50 Power-Ups & Command Palette Overlays */}
        <CommandPaletteModal
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          snapshot={data}
          actions={paletteActions}
          onSelectMember={handleSelectMember}
        />

        <StudioDrawerModal
          open={studioOpen}
          activeTab={studioTab}
          setActiveTab={setStudioTab}
          onClose={() => setStudioOpen(false)}
          snapshot={data}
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
          onOpenKiosk={() => setKioskOpen(true)}
          onTriggerConfetti={triggerCelebrate}
          onSelectWing={(wing) => {
            setSelectedWing(wing);
            document
              .getElementById("standings")
              ?.scrollIntoView({ behavior: "smooth" });
          }}
          onSelectMember={handleSelectMember}
        />

        <WhatIfSimulatorModal
          key={simulatorOpen ? "sim-open" : "sim-closed"}
          open={simulatorOpen}
          onClose={() => setSimulatorOpen(false)}
          rangers={rankedRangers}
        />

        <PixelsWrappedModal
          key={wrappedOpen ? "wrap-open" : "wrap-closed"}
          open={wrappedOpen}
          onClose={() => setWrappedOpen(false)}
          cycleTitle={data.config.cycleTitle}
          rangers={rankedRangers}
          buiras={rankedBuiras}
          logs={data.logs}
          cheers={data.cheers ?? {}}
        />

        <TvStageMode
          key={tvOpen ? "tv-open" : "tv-closed"}
          open={tvOpen}
          onClose={() => setTvOpen(false)}
          cycleTitle={data.config.cycleTitle}
          rangers={rankedRangers}
          buiras={rankedBuiras}
          logs={data.logs}
          cheers={data.cheers ?? {}}
        />

        <KioskDisplayOverlay
          open={kioskOpen}
          snapshot={data}
          onClose={() => setKioskOpen(false)}
        />

        <DslrViewfinderOverlay
          enabled={viewfinder}
          rangerCount={data.rangers.length}
          totalPoints={totalClubPoints}
          lutName={activeLut.name}
        />

        <ShutterConfettiBurst burstKey={burstKey} />
        <ConfettiOverlay burstKey={confettiKey} />

        <TimeTravelReplayModal
          open={replayOpen}
          onClose={() => setReplayOpen(false)}
          rangers={rankedRangers}
          logs={data.logs}
          cycleTitle={data.config.cycleTitle}
        />

        <KnockoutBracketModal
          open={bracketOpen}
          onClose={() => setBracketOpen(false)}
          rangers={rankedRangers}
          buiras={rankedBuiras}
          cheers={data.cheers ?? {}}
          predictions={data.predictions ?? {}}
          onCelebrate={triggerCelebrate}
        />

        <ExposureLabModal
          open={exposureLabOpen}
          onClose={() => setExposureLabOpen(false)}
        />

        <BountyBoardModal
          open={bountyOpen}
          onClose={() => setBountyOpen(false)}
          rangers={rankedRangers}
        />

        <DesignStudioDock onOpenWrapped={() => setWrappedOpen(true)} />
      </div>
    </MotionConfig>
  );
}

function MetricTile({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="passion-card-shadow rounded-2xl border border-[#EAE3D8] bg-white px-4 py-3.5 dark:border-white/10 dark:bg-[#1E1B2C]">
      <p className="text-xs font-medium text-[#7C756B] dark:text-[#9890A6]">
        {label}
      </p>
      <p
        className={`mt-1 truncate text-lg font-bold text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-xl ${
          mono ? "font-mono tabular-nums" : "font-[family-name:var(--font-display)]"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function RangerAvatar({
  name,
  avatarUrl,
  size,
  tone = "neutral",
}: {
  name: string;
  avatarUrl?: string;
  size: "sm" | "md" | "lg";
  tone?: "coral" | "lavender" | "sky" | "neutral";
}) {
  const sizeClass =
    size === "lg"
      ? "h-14 w-14 text-lg"
      : size === "md"
        ? "h-11 w-11 text-sm"
        : "h-9 w-9 text-xs";

  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={name}
        className={`${sizeClass} shrink-0 rounded-full object-cover ring-1 ring-[#E4DDD2] dark:ring-white/15`}
      />
    );
  }

  const toneClass =
    tone === "coral"
      ? "bg-[#FFEBE4] text-[#C94426] ring-1 ring-[#F4C4AD] dark:bg-[#E55B3C]/20 dark:text-[#F7967D] dark:ring-[#E55B3C]/35"
      : tone === "lavender"
        ? "bg-[#ECE9FE] text-[#4B3FA3] ring-1 ring-[#D8D2FA] dark:bg-[#312A56] dark:text-[#C9C2FF] dark:ring-white/15"
        : tone === "sky"
          ? "bg-[#E2F2FE] text-[#1D5E8C] ring-1 ring-[#C5E3FA] dark:bg-[#1E3348] dark:text-[#9FD3F7] dark:ring-white/15"
          : "bg-[#F3EFE8] text-[#4A453E] dark:bg-white/10 dark:text-[#E7E1F2]";

  return (
    <span
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full font-[family-name:var(--font-display)] font-bold ${toneClass}`}
    >
      {getInitials(name)}
    </span>
  );
}
