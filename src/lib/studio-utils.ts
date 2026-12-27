import type { BuiraEntry, LeaderboardSnapshot, PointLog, Ranger } from "./types";

export type SortMode = "points" | "recent" | "name" | "momentum" | "efficiency";
export type DensityMode = "compact" | "comfortable" | "showcase";
export type LutPresetId = "default" | "portra" | "velvia" | "noir" | "cyber";
export type AccentPresetId = "coral" | "amber" | "cobalt" | "emerald" | "violet";
export type CardSkinId = "twilight" | "obsidian" | "cream" | "holo";

export const LUT_PRESETS: Array<{
  id: LutPresetId;
  name: string;
  badge: string;
  filter: string;
}> = [
  { id: "default", name: "Passionfroot Dusk", badge: "Default", filter: "none" },
  {
    id: "portra",
    name: "Kodak Portra 400",
    badge: "Warm Film",
    filter: "sepia(0.14) saturate(1.12) contrast(1.03) brightness(1.02)",
  },
  {
    id: "velvia",
    name: "Fuji Velvia 50",
    badge: "Vivid",
    filter: "saturate(1.32) contrast(1.08)",
  },
  {
    id: "noir",
    name: "Ilford HP5 Noir",
    badge: "Mono B&W",
    filter: "grayscale(1) contrast(1.16)",
  },
  {
    id: "cyber",
    name: "Night Neon Grade",
    badge: "Cool Shift",
    filter: "hue-rotate(-14deg) saturate(1.22) contrast(1.06)",
  },
];

export const ACCENT_PRESETS: Array<{
  id: AccentPresetId;
  name: string;
  primary: string;
  soft: string;
}> = [
  {
    id: "coral",
    name: "Passionfroot Coral",
    primary: "#e55b3c",
    soft: "rgba(229, 91, 60, 0.14)",
  },
  {
    id: "amber",
    name: "Golden Hour",
    primary: "#d97706",
    soft: "rgba(217, 119, 6, 0.14)",
  },
  {
    id: "cobalt",
    name: "Studio Cobalt",
    primary: "#2563eb",
    soft: "rgba(37, 99, 235, 0.14)",
  },
  {
    id: "emerald",
    name: "Shutter Emerald",
    primary: "#059669",
    soft: "rgba(5, 150, 105, 0.14)",
  },
  {
    id: "violet",
    name: "Dusk Violet",
    primary: "#7c3aed",
    soft: "rgba(124, 58, 237, 0.14)",
  },
];

export const MILESTONE_TIERS = [
  { threshold: 50, label: "50 Club", code: "M50" },
  { threshold: 100, label: "Century", code: "M100" },
  { threshold: 250, label: "Quarter-K", code: "M250" },
  { threshold: 500, label: "500 Legend", code: "M500" },
  { threshold: 1000, label: "Grandmaster", code: "M1K" },
] as const;

export const PHOTO_CHALLENGES = [
  "Golden Hour Silhouette near NIT Agartala Knowledge Park at 5:15 PM",
  "Minimalist Geometric Shadows on the Academic Block staircase (f/8, ISO 100)",
  "Motion-Blur Panning Shot of bicycles passing SAC Building at 1/15s",
  "Reflections in rain puddles or glass panes around the Main Gate",
  "Three-frame Photo Essay telling a 30-second story of late-night club edits",
  "Design a monochrome typographic poster using only two weights and one accent",
  "Shoot a candid portrait using only natural window rim light",
  "Create a 15-second rhythmic match-cut reel of campus textures",
] as const;

export const CLUB_NICKNAMES = [
  "Aperture Alchemist",
  "Golden Hour Chaser",
  "Night-Render Ninja",
  "Shutter Sniper",
  "Bezier Architect",
  "Keyframe Wizard",
  "RAW File Whisperer",
  "Color-Grade Sage",
  "Midnight Exporter",
  "Focal Length Phantom",
] as const;

export const BUIRA_COMPLIMENTS = [
  "Survived three straight all-nighters without dropping a single RAW frame.",
  "Knows every keyboard shortcut in Premiere and still checks the histogram.",
  "Shows up before call-time with spare batteries and two memory cards.",
  "Turns chaotic raw clips into campus cinema before sunrise.",
  "Legends say their export bar never freezes at 99%.",
] as const;

export function getEarnedMilestones(points: number) {
  return MILESTONE_TIERS.filter((m) => points >= m.threshold);
}

export function getMomentumPoints(
  id: string,
  logs: PointLog[],
  days = 7
): number {
  const cutoff = Date.now() - days * 24 * 3600 * 1000;
  return logs
    .filter((l) => l.rangerId === id && Date.parse(l.createdAt) >= cutoff)
    .reduce((sum, l) => sum + l.delta, 0);
}

export function getEfficiencyAvg(id: string, points: number, logs: PointLog[]) {
  const count = logs.filter((l) => l.rangerId === id && l.delta > 0).length;
  if (count === 0) return points;
  return Math.round(points / count);
}

export function playShutterSound(enabled: boolean) {
  if (!enabled || typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Crisp mechanical two-click DSLR shutter sound
    [0, 0.055].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(i === 0 ? 1100 : 820, now + offset);
      osc.frequency.exponentialRampToValueAtTime(140, now + offset + 0.035);
      gain.gain.setValueAtTime(0.08, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.045);
    });
  } catch {
    // ignore audio autoplay block
  }
}

export function playSuccessChime(enabled: boolean) {
  if (!enabled || typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.05, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.24);
    });
  } catch {
    // ignore audio autoplay block
  }
}

function triggerFileDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportStandingsCsv(snapshot: LeaderboardSnapshot) {
  const rows: string[] = [
    "Category,Rank,Name,Wing,Batch,Points,Note,UpdatedAt",
  ];
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;

  snapshot.rangers.forEach((r, idx) => {
    rows.push(
      [
        "Ranger",
        String(idx + 1),
        esc(r.name),
        esc(r.wing),
        esc(r.batch || ""),
        String(r.points),
        esc(""),
        esc(r.updatedAt),
      ].join(",")
    );
  });

  (snapshot.buiras ?? []).forEach((b, idx) => {
    rows.push(
      [
        "Buira",
        String(idx + 1),
        esc(b.name),
        esc(b.wing),
        esc(b.batch || ""),
        String(b.points),
        esc(b.note || ""),
        esc(b.updatedAt),
      ].join(",")
    );
  });

  triggerFileDownload(
    new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" }),
    `pixels-rotm-${snapshot.config.cycleTitle.toLowerCase().replace(/\s+/g, "-")}.csv`
  );
}

export function exportStandingsJson(snapshot: LeaderboardSnapshot) {
  triggerFileDownload(
    new Blob([JSON.stringify(snapshot, null, 2)], {
      type: "application/json",
    }),
    `pixels-rotm-${snapshot.config.cycleTitle.toLowerCase().replace(/\s+/g, "-")}.json`
  );
}

export function formatWhatsAppSummary(
  snapshot: LeaderboardSnapshot,
  siteUrl: string
): string {
  const topRangers = snapshot.rangers
    .slice(0, 5)
    .map((r, i) => `${i + 1}. ${r.name} (${r.wing}) - ${r.points} pts`)
    .join("\n");
  const topBuira = (snapshot.buiras ?? [])[0];
  return [
    `*Pixels Club, NIT Agartala - ${snapshot.config.cycleTitle}*`,
    "",
    "*Ranger of the Month Standings:*",
    topRangers || "No Rangers added yet.",
    "",
    topBuira
      ? `*Buira of the Month #1:* ${topBuira.name} (${topBuira.points} pts) - ${topBuira.note}`
      : "",
    "",
    `Live Leaderboard: ${siteUrl}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function downloadLeaderboardPosterPng(
  snapshot: LeaderboardSnapshot
) {
  const width = 1200;
  const height = 960;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#121024");
  grad.addColorStop(0.55, "#261F49");
  grad.addColorStop(1, "#C95D52");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  try {
    const logo = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new window.Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = "/images/pixels-mark-white.png";
    });
    ctx.drawImage(logo, 72, 54, 48, 48);
  } catch {
    // proceed without logo if image blocked
  }

  ctx.fillStyle = "#FBC59F";
  ctx.font = "600 22px ui-monospace, monospace";
  ctx.fillText("PIXELS CLUB - NIT AGARTALA", 136, 86);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 48px Georgia, serif";
  ctx.fillText(`Standings Snapshot - ${snapshot.config.cycleTitle}`, 72, 160);

  // Cream sheet
  ctx.fillStyle = "#FDFBF7";
  ctx.beginPath();
  ctx.roundRect(72, 200, width - 144, 660, 28);
  ctx.fill();

  const list = snapshot.rangers.slice(0, 5);
  list.forEach((r: Ranger, i: number) => {
    const y = 248 + i * 110;
    ctx.fillStyle = i === 0 ? "#FFF1E8" : "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(108, y, width - 216, 88, 18);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = i === 0 ? "#F4C4AD" : "#EAE3D8";
    ctx.stroke();

    ctx.fillStyle = i === 0 ? "#E55B3C" : "#1F1D1A";
    ctx.font = "700 24px ui-monospace, monospace";
    ctx.fillText(`#${i + 1}`, 136, y + 52);

    ctx.fillStyle = "#1F1D1A";
    ctx.font = "700 28px Georgia, serif";
    ctx.fillText(r.name, 206, y + 46);

    ctx.fillStyle = "#615A52";
    ctx.font = "500 18px system-ui, sans-serif";
    ctx.fillText(
      `${r.wing}${r.batch ? ` - Batch ${r.batch}` : ""}`,
      206,
      y + 72
    );

    ctx.fillStyle = i === 0 ? "#E55B3C" : "#1F1D1A";
    ctx.font = "700 28px ui-monospace, monospace";
    const score = `${r.points} pts`;
    const sw = ctx.measureText(score).width;
    ctx.fillText(score, width - 140 - sw, y + 54);
  });

  const topBuira: BuiraEntry | undefined = (snapshot.buiras ?? [])[0];
  if (topBuira) {
    ctx.fillStyle = "#4A453E";
    ctx.font = "600 20px system-ui, sans-serif";
    ctx.fillText(
      `Buira of the Month #1: ${topBuira.name} (${topBuira.points} pts)`,
      108,
      826
    );
  }

  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.font = "600 20px ui-monospace, monospace";
  ctx.fillText("rotm.pixelsnita.in", 72, 912);

  const url = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  a.download = "pixels-club-standings.png";
  a.click();
}
