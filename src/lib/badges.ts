import type { PointLog } from "./types";

export interface AchievementBadge {
  id: string;
  label: string;
  description: string;
  tone: "coral" | "gold" | "lavender" | "emerald" | "sky";
}

export function computeEntryBadges(params: {
  id: string;
  rank: number;
  points: number;
  updatedAt: string;
  logs: PointLog[];
  cheersCount?: number;
  kind?: "ranger" | "buira";
}): AchievementBadge[] {
  const {
    id,
    rank,
    points,
    updatedAt,
    logs,
    cheersCount = 0,
    kind = "ranger",
  } = params;

  const entryLogs = logs.filter((l) => l.rangerId === id);
  const badges: AchievementBadge[] = [];

  if (rank === 1 && points > 0) {
    badges.push({
      id: "apex-leader",
      label: kind === "buira" ? "Buira #1" : "Apex #1",
      description: "Currently leading the cycle standings.",
      tone: "coral",
    });
  } else if (rank <= 3 && points > 0) {
    badges.push({
      id: "podium-elite",
      label: "Podium",
      description: "Ranked inside the Top 3 podium.",
      tone: "lavender",
    });
  }

  const updatedMs = Date.parse(updatedAt);
  if (!Number.isNaN(updatedMs) && Date.now() - updatedMs <= 24 * 3600 * 1000) {
    badges.push({
      id: "on-fire",
      label: "24h Active",
      description: "Logged contribution activity within the last 24 hours.",
      tone: "emerald",
    });
  }

  if (entryLogs.some((l) => l.delta >= 40)) {
    badges.push({
      id: "clutch-drop",
      label: "Clutch +40",
      description: "Earned 40+ points in a single high-impact award.",
      tone: "gold",
    });
  }

  if (entryLogs.length >= 3) {
    badges.push({
      id: "hat-trick",
      label: "Consistent",
      description: `${entryLogs.length} logged contribution drops this cycle.`,
      tone: "sky",
    });
  }

  if (points >= 300) {
    badges.push({
      id: "titan-300",
      label: "300+ Club",
      description: "Crossed 300 total points in the active cycle.",
      tone: "gold",
    });
  } else if (points >= 100) {
    badges.push({
      id: "century-100",
      label: "100+ Club",
      description: "Crossed 100 total points in the active cycle.",
      tone: "sky",
    });
  }

  if (cheersCount >= 5) {
    badges.push({
      id: "fan-favorite",
      label: "Fan Favorite",
      description: `Received ${cheersCount} Shutter Snap cheers from the club.`,
      tone: "coral",
    });
  }

  return badges;
}
