"use client";

import { useSyncExternalStore } from "react";

export type AccentPreset = "coral" | "gold" | "emerald" | "violet";
export type TypographyMood = "editorial" | "swiss" | "mono";
export type RowDensity = "cozy" | "compact";

export interface DesignStudioSettings {
  accent: AccentPreset;
  typography: TypographyMood;
  viewfinderGrid: boolean;
  scanlines: boolean;
  monochrome: boolean;
  auroraParticles: boolean;
  showExif: boolean;
  density: RowDensity;
  enhancedTilt: boolean;
  filmGrain: boolean;
}

export const DEFAULT_STUDIO_SETTINGS: DesignStudioSettings = {
  accent: "coral",
  typography: "editorial",
  viewfinderGrid: false,
  scanlines: false,
  monochrome: false,
  auroraParticles: true,
  showExif: true,
  density: "cozy",
  enhancedTilt: true,
  filmGrain: true,
};

const STORAGE_KEY = "pixels-design-studio-v1";
const EVENT_NAME = "pixels-studio-change";

let cachedRaw: string | null = null;
let cachedSnapshot: DesignStudioSettings = DEFAULT_STUDIO_SETTINGS;

export function applyStudioToDocument(settings: DesignStudioSettings) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.accent = settings.accent;
  root.dataset.typo = settings.typography;
  root.dataset.scanlines = settings.scanlines ? "on" : "off";
  root.dataset.mono = settings.monochrome ? "on" : "off";
}

export function getDesignStudioSnapshot(): DesignStudioSettings {
  if (typeof window === "undefined") return DEFAULT_STUDIO_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedSnapshot;
    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = DEFAULT_STUDIO_SETTINGS;
      return cachedSnapshot;
    }
    const parsed = JSON.parse(raw) as Partial<DesignStudioSettings>;
    cachedSnapshot = { ...DEFAULT_STUDIO_SETTINGS, ...parsed };
    return cachedSnapshot;
  } catch {
    return DEFAULT_STUDIO_SETTINGS;
  }
}

export function getDesignStudioServerSnapshot(): DesignStudioSettings {
  return DEFAULT_STUDIO_SETTINGS;
}

export function updateDesignStudioSettings(
  patch:
    | Partial<DesignStudioSettings>
    | ((prev: DesignStudioSettings) => DesignStudioSettings)
) {
  const current = getDesignStudioSnapshot();
  const next =
    typeof patch === "function" ? patch(current) : { ...current, ...patch };
  try {
    const serialized = JSON.stringify(next);
    localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedSnapshot = next;
  } catch {
    cachedSnapshot = next;
  }
  applyStudioToDocument(next);
  window.dispatchEvent(new Event(EVENT_NAME));
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT_NAME, callback);
  return () => window.removeEventListener(EVENT_NAME, callback);
}

export function useDesignStudio(): DesignStudioSettings {
  return useSyncExternalStore(
    subscribe,
    getDesignStudioSnapshot,
    getDesignStudioServerSnapshot
  );
}
