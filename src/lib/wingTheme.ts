export interface WingVisualMeta {
  wing: string;
  accentHex: string;
  badgeBg: string;
  badgeText: string;
  borderLeft: string;
  exifTag: string;
  shortCode: string;
}

const WING_META_MAP: Record<string, WingVisualMeta> = {
  Photography: {
    wing: "Photography",
    accentHex: "#E55B3C",
    badgeBg: "bg-[#FFEBE4] dark:bg-[#E55B3C]/20",
    badgeText: "text-[#C94426] dark:text-[#F7967D]",
    borderLeft: "border-l-[#E55B3C]",
    exifTag: "35mm · f/1.4 · 1/500s",
    shortCode: "PHO",
  },
  Design: {
    wing: "Design",
    accentHex: "#7C3AED",
    badgeBg: "bg-[#EFEAFD] dark:bg-[#7C3AED]/20",
    badgeText: "text-[#5B21B6] dark:text-[#C4B5FD]",
    borderLeft: "border-l-[#7C3AED]",
    exifTag: "Vector · CMYK · 300dpi",
    shortCode: "DSN",
  },
  "Video & Editing": {
    wing: "Video & Editing",
    accentHex: "#0EA5E9",
    badgeBg: "bg-[#E2F2FE] dark:bg-[#0EA5E9]/20",
    badgeText: "text-[#0369A1] dark:text-[#7DD3FC]",
    borderLeft: "border-l-[#0EA5E9]",
    exifTag: "4K · 60fps · Rec.709",
    shortCode: "VID",
  },
  Cinematography: {
    wing: "Cinematography",
    accentHex: "#D97706",
    badgeBg: "bg-[#FEF3C7] dark:bg-[#D97706]/20",
    badgeText: "text-[#B45309] dark:text-[#FCD34D]",
    borderLeft: "border-l-[#D97706]",
    exifTag: "24mm · Anamorphic · Log",
    shortCode: "CIN",
  },
  "Content & PR": {
    wing: "Content & PR",
    accentHex: "#10B981",
    badgeBg: "bg-[#EAF7EF] dark:bg-emerald-500/20",
    badgeText: "text-[#1D7A46] dark:text-emerald-300",
    borderLeft: "border-l-[#10B981]",
    exifTag: "Editorial · AP · Live",
    shortCode: "PR",
  },
  "Tech & Web": {
    wing: "Tech & Web",
    accentHex: "#EC4899",
    badgeBg: "bg-[#FCE7F3] dark:bg-pink-500/20",
    badgeText: "text-[#BE185D] dark:text-pink-300",
    borderLeft: "border-l-[#EC4899]",
    exifTag: "TS · Next 16 · 60fps",
    shortCode: "DEV",
  },
};

const FALLBACK_META: WingVisualMeta = {
  wing: "Pixels",
  accentHex: "#E55B3C",
  badgeBg: "bg-[#F3EFE8] dark:bg-white/10",
  badgeText: "text-[#4A453E] dark:text-[#D4CEC4]",
  borderLeft: "border-l-[#E55B3C]",
  exifTag: "Pixels · NITA · Studio",
  shortCode: "PIX",
};

export function getWingVisualMeta(wing: string): WingVisualMeta {
  return WING_META_MAP[wing] ?? { ...FALLBACK_META, wing };
}

/** Deterministic 7x7 member matrix pattern for Collector Card backsides */
export function buildMemberMatrix(seedId: string): boolean[][] {
  let hash = 2166136261;
  for (let i = 0; i < seedId.length; i++) {
    hash ^= seedId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const size = 7;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );
  // Symmetric horizontal pattern (like classic identicons / QR art)
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < 4; c++) {
      hash ^= (r * 13 + c * 7) & 0xff;
      hash = Math.imul(hash, 16777619);
      const on = ((hash >>> 3) & 1) === 1;
      grid[r][c] = on;
      grid[r][size - 1 - c] = on;
    }
  }
  // Anchor corners
  grid[0][0] = true;
  grid[0][6] = true;
  grid[6][0] = true;
  return grid;
}
