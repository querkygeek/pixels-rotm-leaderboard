"use client";

import { useEffect, useRef, useState } from "react";
import NextImage from "next/image";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  Camera,
  CaretLeft,
  CaretRight,
  Check,
  Crown,
  DownloadSimple,
  FileSvg,
  Heart,
  Lightning,
  Medal,
  ShareNetwork,
  Sparkle,
  X,
} from "@phosphor-icons/react";
import { formatExactDate, getInitials } from "@/lib/format";
import {
  getEarnedMilestones,
  playShutterSound,
  type CardSkinId,
} from "@/lib/studio-utils";
import type { BuiraEntry, PointLog, Ranger } from "@/lib/types";

export type SelectedShowcaseEntry =
  | { kind: "ranger"; item: Ranger; rank: number }
  | { kind: "buira"; item: BuiraEntry; rank: number };

interface CollectorCardModalProps {
  entry: SelectedShowcaseEntry | null;
  cycleTitle: string;
  logs: PointLog[];
  cheersCount?: number;
  onCheer?: (id: string) => void;
  onPrevCard?: () => void;
  onNextCard?: () => void;
  soundEnabled?: boolean;
  onClose: () => void;
}

const CARD_SKINS: Array<{
  id: CardSkinId;
  label: string;
  bgClass: string;
  canvasStops: [string, string, string];
}> = [
  {
    id: "twilight",
    label: "Twilight",
    bgClass: "passion-hero-bg",
    canvasStops: ["#121024", "#362658", "#EA7D58"],
  },
  {
    id: "obsidian",
    label: "Obsidian Gold",
    bgClass: "bg-gradient-to-br from-[#141417] via-[#27221B] to-[#9A6E2A]",
    canvasStops: ["#141417", "#2A2319", "#C59038"],
  },
  {
    id: "cream",
    label: "Cream",
    bgClass: "bg-gradient-to-br from-[#F4EDE2] via-[#EFE7DA] to-[#FBD6C6]",
    canvasStops: ["#EAE0D0", "#F4EAE0", "#F5B89E"],
  },
  {
    id: "holo",
    label: "Holo Prism",
    bgClass: "bg-gradient-to-br from-[#231D4E] via-[#4C3889] to-[#4F9AC9]",
    canvasStops: ["#1D1844", "#553E96", "#4F9AC9"],
  },
];

function getTierTitle(kind: "ranger" | "buira", rank: number, points: number) {
  if (kind === "buira") {
    if (rank === 1) return "Supreme Campus Legend";
    if (rank <= 3) return "Club Room Veteran";
    return "Honorary Buira";
  }
  if (rank === 1) return "Apex Shutter Leader";
  if (rank === 2) return "Golden Hour Contender";
  if (rank === 3) return "Podium Vanguard";
  if (points >= 100) return "Active Field Ranger";
  return "Rising Pixels Ranger";
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function CollectorCardModal({
  entry,
  cycleTitle,
  logs,
  cheersCount = 0,
  onCheer,
  onPrevCard,
  onNextCard,
  soundEnabled = false,
  onClose,
}: CollectorCardModalProps) {
  const shouldReduceMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [activePanel, setActivePanel] = useState<"card" | "logs">("card");
  const [snapCount, setSnapCount] = useState(0);
  const [skin, setSkin] = useState<CardSkinId>("twilight");
  const [aspect, setAspect] = useState<"story" | "square">("story");
  const [customTagline, setCustomTagline] = useState("");

  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);
  const smoothX = useSpring(pointerX, { stiffness: 220, damping: 24 });
  const smoothY = useSpring(pointerY, { stiffness: 220, damping: 24 });

  const rotateX = useTransform(smoothY, [0, 1], [10, -10]);
  const rotateY = useTransform(smoothX, [0, 1], [-12, 12]);
  const glareX = useTransform(smoothX, [0, 1], [0, 100]);
  const glareY = useTransform(smoothY, [0, 1], [0, 100]);
  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 240, 224, 0.34), rgba(201, 194, 255, 0.14) 35%, transparent 70%)`;

  useEffect(() => {
    pointerX.set(0.5);
    pointerY.set(0.5);
  }, [entry?.item.id, pointerX, pointerY]);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (shouldReduceMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    pointerX.set(x);
    pointerY.set(y);
  }

  function handlePointerLeave() {
    pointerX.set(0.5);
    pointerY.set(0.5);
  }

  async function handleCopyShareLink() {
    if (!entry) return;
    const shareUrl = `${window.location.origin}/?card=${encodeURIComponent(entry.item.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this Ranger card link:", shareUrl);
    }
  }

  function triggerShutterCelebrate() {
    playShutterSound(soundEnabled);
    if (shouldReduceMotion) return;
    setSnapCount((c) => c + 1);
  }

  function handleDownloadSvgBadge() {
    if (!entry) return;
    const safeName = entry.item.name.replace(/[<>&"]/g, "");
    const safeWing = entry.item.wing.replace(/[<>&"]/g, "");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="240" viewBox="0 0 640 240">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#121024"/>
      <stop offset="100%" stop-color="#7B4263"/>
    </linearGradient>
  </defs>
  <rect width="640" height="240" rx="28" fill="url(#g)"/>
  <rect x="20" y="20" width="600" height="200" rx="22" fill="#FDFBF7"/>
  <text x="48" y="64" font-family="monospace" font-size="14" font-weight="700" fill="#E55B3C">PIXELS CLUB NIT AGARTALA - ${cycleTitle}</text>
  <text x="48" y="116" font-family="Georgia, serif" font-size="34" font-weight="700" fill="#1F1D1A">${safeName}</text>
  <text x="48" y="148" font-family="sans-serif" font-size="16" fill="#615A52">${entry.kind === "buira" ? "Buira" : "Ranger"} #${entry.rank} - ${safeWing}</text>
  <text x="48" y="196" font-family="monospace" font-size="28" font-weight="700" fill="#E55B3C">${entry.item.points} PTS</text>
</svg>`;
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pixels-badge-${entry.item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function handleDownloadPng() {
    if (!entry || downloading) return;
    setDownloading(true);
    playShutterSound(soundEnabled);

    try {
      const width = 1080;
      const height = aspect === "square" ? 1080 : 1350;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const skinMeta =
        CARD_SKINS.find((s) => s.id === skin) ?? CARD_SKINS[0];
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, skinMeta.canvasStops[0]);
      bgGrad.addColorStop(0.55, skinMeta.canvasStops[1]);
      bgGrad.addColorStop(1, skinMeta.canvasStops[2]);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      const isLightSkin = skin === "cream";
      const headerTextCol = isLightSkin ? "#1F1D1A" : "#FFFFFF";
      const accentLabelCol = isLightSkin ? "#C94426" : "#FBC59F";

      try {
        const logoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new window.Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = isLightSkin
            ? "/images/pixels-mark-dark.png"
            : "/images/pixels-mark-white.png";
        });
        ctx.drawImage(logoImg, 84, 68, 48, 48);
        ctx.fillStyle = accentLabelCol;
        ctx.font = "600 24px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText("PIXELS CLUB - NIT AGARTALA", 148, 102);
      } catch {
        ctx.fillStyle = accentLabelCol;
        ctx.font = "600 24px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText("PIXELS CLUB - NIT AGARTALA", 84, 102);
      }

      ctx.fillStyle = isLightSkin ? "#4A453E" : "rgba(255,255,255,0.82)";
      ctx.font = "500 22px ui-monospace, SFMono-Regular, monospace";
      const cycleText = cycleTitle.toUpperCase();
      const cycleWidth = ctx.measureText(cycleText).width;
      ctx.fillText(cycleText, width - 84 - cycleWidth, 102);

      ctx.fillStyle = headerTextCol;
      ctx.font = "600 58px Georgia, serif";
      ctx.fillText(
        entry.kind === "buira" ? "Buira of the Month" : "Ranger of the Month",
        84,
        186
      );

      const cardX = 84;
      const cardY = 236;
      const cardW = width - 168;
      const cardH = height - 340;

      ctx.save();
      ctx.shadowColor = "rgba(18, 16, 36, 0.28)";
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 18;
      drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
      ctx.fillStyle = "#FDFBF7";
      ctx.fill();
      ctx.restore();

      const pillX = cardX + 52;
      const pillY = cardY + 50;
      drawRoundedRect(ctx, pillX, pillY, 210, 52, 26);
      ctx.fillStyle = entry.rank === 1 ? "#E55B3C" : "#1F1D1A";
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 22px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText(`RANK #${entry.rank}`, pillX + 40, pillY + 34);

      const tier = getTierTitle(entry.kind, entry.rank, entry.item.points);
      ctx.fillStyle = "#615A52";
      ctx.font = "600 20px ui-monospace, SFMono-Regular, monospace";
      const tierW = ctx.measureText(tier).width;
      ctx.fillText(tier, cardX + cardW - 52 - tierW, pillY + 34);

      const avX = cardX + 122;
      const avY = cardY + 190;
      ctx.beginPath();
      ctx.arc(avX, avY, 64, 0, Math.PI * 2);
      ctx.fillStyle = "#FFEBE4";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#F4C4AD";
      ctx.stroke();

      ctx.fillStyle = "#C94426";
      ctx.font = "700 42px Georgia, serif";
      const initials = getInitials(entry.item.name);
      const initW = ctx.measureText(initials).width;
      ctx.fillText(initials, avX - initW / 2, avY + 14);

      ctx.fillStyle = "#1F1D1A";
      ctx.font = "700 54px Georgia, serif";
      ctx.fillText(entry.item.name, cardX + 52, cardY + 332, cardW - 104);

      ctx.fillStyle = "#615A52";
      ctx.font = "600 28px system-ui, sans-serif";
      const subtitleLine = entry.item.batch
        ? `${entry.item.wing} Wing  -  Batch ${entry.item.batch}`
        : `${entry.item.wing} Wing`;
      ctx.fillText(subtitleLine, cardX + 52, cardY + 382, cardW - 104);

      drawRoundedRect(ctx, cardX + 52, cardY + 428, cardW - 104, 156, 26);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#EAE3D8";
      ctx.stroke();

      ctx.fillStyle = "#7C756B";
      ctx.font = "600 20px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("OFFICIAL STANDING SCORE", cardX + 86, cardY + 476);

      ctx.fillStyle = "#E55B3C";
      ctx.font = "700 72px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText(`${entry.item.points} PTS`, cardX + 86, cardY + 554);

      const highlightText =
        customTagline.trim() ||
        (entry.kind === "buira"
          ? entry.item.note
          : logs[0]?.reason ?? "Verified active contributor for Pixels Club");
      ctx.fillStyle = "#4A453E";
      ctx.font = "500 24px system-ui, sans-serif";
      ctx.fillText(highlightText.slice(0, 74), cardX + 52, cardY + 648, cardW - 104);

      ctx.fillStyle = isLightSkin ? "#1F1D1A" : "rgba(255, 255, 255, 0.88)";
      ctx.font = "600 22px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("rotm.pixelsnita.in", 84, height - 48);

      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      const slug = entry.item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      a.href = url;
      a.download = `pixels-${entry.kind}-${slug}-${aspect}.png`;
      a.click();
    } finally {
      setDownloading(false);
    }
  }

  const activeSkin = CARD_SKINS.find((s) => s.id === skin) ?? CARD_SKINS[0];
  const milestones = entry ? getEarnedMilestones(entry.item.points) : [];

  return (
    <AnimatePresence>
      {entry ? (
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#16132B]/70 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={
              shouldReduceMotion ? false : { opacity: 0, scale: 0.96, y: 10 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`${entry.item.name} spotlight card`}
            className="w-full max-w-xl rounded-3xl border border-[#EAE3D8] bg-[#FDFBF7] p-5 shadow-2xl dark:border-white/15 dark:bg-[#1A1727] sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-full border border-[#E4DDD2] bg-white p-1 dark:border-white/10 dark:bg-[#12101D]">
                <button
                  type="button"
                  onClick={() => setActivePanel("card")}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                    activePanel === "card"
                      ? "bg-[#1F1D1A] text-white dark:bg-[#E55B3C]"
                      : "text-[#615A52] hover:text-[#1F1D1A] dark:text-[#B8B0C4]"
                  }`}
                >
                  <Sparkle size={13} weight="fill" />
                  <span>3D Collector Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActivePanel("logs")}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                    activePanel === "logs"
                      ? "bg-[#1F1D1A] text-white dark:bg-[#E55B3C]"
                      : "text-[#615A52] hover:text-[#1F1D1A] dark:text-[#B8B0C4]"
                  }`}
                >
                  <Lightning size={13} weight="fill" />
                  <span>Point Log ({logs.length})</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {onPrevCard ? (
                  <button
                    type="button"
                    onClick={onPrevCard}
                    aria-label="Previous card"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E4DDD2] bg-white text-[#615A52] transition-colors hover:text-[#1F1D1A] dark:border-white/10 dark:bg-[#262238] dark:text-[#B8B0C4]"
                  >
                    <CaretLeft size={14} weight="bold" />
                  </button>
                ) : null}
                {onNextCard ? (
                  <button
                    type="button"
                    onClick={onNextCard}
                    aria-label="Next card"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E4DDD2] bg-white text-[#615A52] transition-colors hover:text-[#1F1D1A] dark:border-white/10 dark:bg-[#262238] dark:text-[#B8B0C4]"
                  >
                    <CaretRight size={14} weight="bold" />
                  </button>
                ) : null}
                {onCheer && entry ? (
                  <button
                    type="button"
                    onClick={() => onCheer(entry.item.id)}
                    aria-label="Cheer this member"
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-[#E4DDD2] bg-white px-2.5 font-mono text-xs font-semibold text-[#615A52] transition-colors hover:border-[#E55B3C]/60 hover:text-[#E55B3C] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4]"
                  >
                    <Heart
                      size={13}
                      weight={cheersCount > 0 ? "fill" : "bold"}
                      className={cheersCount > 0 ? "text-[#E55B3C]" : ""}
                    />
                    <span className="tabular-nums">{cheersCount}</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close modal"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E4DDD2] bg-white text-[#615A52] transition-colors hover:text-[#1F1D1A] dark:border-white/10 dark:bg-[#262238] dark:text-[#B8B0C4]"
                >
                  <X size={15} weight="bold" />
                </button>
              </div>
            </div>

            {activePanel === "card" ? (
              <div className="mt-4">
                {/* Skin & Aspect Selectors */}
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {CARD_SKINS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSkin(s.id)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          skin === s.id
                            ? "bg-[#1F1D1A] text-white dark:bg-[#E55B3C]"
                            : "border border-[#E4DDD2] bg-white text-[#615A52] dark:border-white/10 dark:bg-[#12101D] dark:text-[#B8B0C4]"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                  <div className="inline-flex rounded-full border border-[#E4DDD2] bg-white p-0.5 text-[11px] font-mono dark:border-white/10 dark:bg-[#12101D]">
                    {(["story", "square"] as const).map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setAspect(a)}
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${
                          aspect === a
                            ? "bg-[#E55B3C] text-white"
                            : "text-[#615A52] dark:text-[#B8B0C4]"
                        }`}
                      >
                        {a === "story" ? "9:16" : "1:1"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3D Perspective Container */}
                <div
                  ref={cardRef}
                  onPointerMove={handlePointerMove}
                  onPointerLeave={handlePointerLeave}
                  style={{ perspective: 1100 }}
                  className="mx-auto w-full max-w-md"
                >
                  <motion.div
                    style={
                      shouldReduceMotion
                        ? undefined
                        : {
                            rotateX,
                            rotateY,
                            transformStyle: "preserve-3d",
                          }
                    }
                    className={`${activeSkin.bgClass} relative overflow-hidden rounded-3xl border border-white/20 p-4 shadow-[0_24px_50px_rgba(18,16,36,0.34)] sm:p-5`}
                  >
                    {!shouldReduceMotion ? (
                      <motion.div
                        aria-hidden="true"
                        style={{ background: glareBackground }}
                        className="pointer-events-none absolute inset-0 z-10"
                      />
                    ) : null}

                    {!shouldReduceMotion && (entry.rank === 1 || snapCount > 0) ? (
                      <motion.div
                        key={`${entry.item.id}-${snapCount}`}
                        initial={{ opacity: 0.78 }}
                        animate={{ opacity: 0 }}
                        transition={{ duration: 0.65, ease: "easeOut" }}
                        className="pointer-events-none absolute inset-0 z-20 bg-white"
                      />
                    ) : null}

                    <div className="relative z-0">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-2 whitespace-nowrap font-mono text-[10px] font-semibold uppercase tracking-[0.14em] sm:text-[11px] sm:tracking-[0.16em] ${
                            skin === "cream" ? "text-[#C94426]" : "text-[#FBC59F]"
                          }`}
                        >
                          <NextImage
                            src={
                              skin === "cream"
                                ? "/images/pixels-mark-dark.png"
                                : "/images/pixels-mark-white.png"
                            }
                            alt="Pixels Club"
                            width={18}
                            height={18}
                            className="h-[18px] w-[18px] object-contain"
                          />
                          <span>Pixels Club NITA</span>
                        </span>
                        <span
                          className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                            skin === "cream"
                              ? "bg-white text-[#4A453E]"
                              : "border border-white/20 bg-white/10 text-white backdrop-blur-sm"
                          }`}
                        >
                          {cycleTitle}
                        </span>
                      </div>

                      <div className="mt-4 rounded-2xl border border-white/20 bg-white/95 p-4 text-[#1F1D1A] shadow-lg backdrop-blur-md sm:p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 font-mono text-xs font-bold text-white ${
                              entry.rank === 1 ? "bg-[#E55B3C]" : "bg-[#1F1D1A]"
                            }`}
                          >
                            {entry.kind === "buira" ? (
                              <Medal size={13} weight="fill" />
                            ) : (
                              <Crown size={13} weight="fill" />
                            )}
                            <span>
                              {entry.kind === "buira" ? "Buira" : "Ranger"} #
                              {entry.rank}
                            </span>
                          </span>
                          <span className="truncate font-mono text-[11px] font-semibold text-[#615A52]">
                            {getTierTitle(entry.kind, entry.rank, entry.item.points)}
                          </span>
                        </div>

                        <div className="mt-4 flex items-center gap-4">
                          <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#FFEBE4] font-[family-name:var(--font-display)] text-lg font-bold text-[#C94426] ring-1 ring-[#F4C4AD]">
                            {getInitials(entry.item.name)}
                          </span>
                          <div className="min-w-0">
                            <h3 className="truncate font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[#1F1D1A]">
                              {entry.item.name}
                            </h3>
                            <p className="text-xs font-semibold text-[#615A52]">
                              {entry.item.wing}
                              {entry.item.batch
                                ? ` - Batch ${entry.item.batch}`
                                : ""}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex items-end justify-between rounded-xl border border-[#EAE3D8] bg-[#FAF7F2] px-4 py-3">
                          <div>
                            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7C756B]">
                              Verified Score
                            </p>
                            <p className="font-mono text-3xl font-bold tabular-nums text-[#E55B3C]">
                              {entry.item.points}
                              <span className="ml-1.5 text-xs font-semibold text-[#7C756B]">
                                pts
                              </span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={triggerShutterCelebrate}
                            className="inline-flex h-8 items-center gap-1 rounded-full bg-white px-2.5 font-mono text-[11px] font-semibold text-[#4A453E] ring-1 ring-[#E4DDD2] transition-transform active:scale-[0.96]"
                          >
                            <Camera size={13} weight="bold" />
                            <span>Snap</span>
                          </button>
                        </div>

                        {milestones.length > 0 ? (
                          <div className="mt-3 flex flex-wrap gap-1">
                            {milestones.map((m) => (
                              <span
                                key={m.code}
                                className="rounded-full bg-[#EFEAFD] px-2 py-0.5 font-mono text-[10px] font-bold text-[#4B3FA3]"
                              >
                                {m.code}
                              </span>
                            ))}
                          </div>
                        ) : null}

                        <p className="mt-3 text-xs leading-relaxed text-[#4A453E]">
                          {customTagline.trim() ||
                            (entry.kind === "buira"
                              ? entry.item.note
                              : logs[0]?.reason ??
                                "Active Pixels Club contributor this cycle.")}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* Custom Tagline Input */}
                <input
                  type="text"
                  value={customTagline}
                  onChange={(e) => setCustomTagline(e.target.value)}
                  maxLength={74}
                  placeholder="Optional custom caption stamp for PNG export..."
                  aria-label="Custom card tagline"
                  className="mt-3 h-9 w-full rounded-xl border border-[#E4DDD2] bg-white px-3 text-xs text-[#1F1D1A] placeholder:text-[#7C756B] focus:border-[#E55B3C] focus:outline-none dark:border-white/10 dark:bg-[#12101D] dark:text-[#F8F5EF]"
                />

                {/* Action Row */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={() => void handleDownloadPng()}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-t from-[#26231F] to-[#3B3732] px-4 text-sm font-semibold text-[#FAF7F2] shadow-sm transition-[transform,opacity] duration-150 ease-out hover:opacity-95 active:scale-[0.98] disabled:opacity-50 dark:from-[#E55B3C] dark:to-[#F07356] dark:text-white"
                  >
                    <DownloadSimple size={16} weight="bold" />
                    <span>
                      {downloading
                        ? "Rendering..."
                        : `Download ${aspect === "square" ? "1:1" : "Story"} PNG`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSvgBadge}
                    title="Download Vector SVG Badge"
                    className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E4DDD2] bg-white px-3 text-xs font-semibold text-[#1F1D1A] hover:bg-[#FAF7F2] active:scale-[0.98] dark:border-white/15 dark:bg-[#262238] dark:text-[#F8F5EF]"
                  >
                    <FileSvg size={16} weight="bold" />
                    <span>SVG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyShareLink()}
                    className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E4DDD2] bg-white px-3.5 text-xs font-semibold text-[#1F1D1A] hover:bg-[#FAF7F2] active:scale-[0.98] dark:border-white/15 dark:bg-[#262238] dark:text-[#F8F5EF]"
                  >
                    {copied ? (
                      <>
                        <Check size={15} weight="bold" className="text-[#1D7A46]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <ShareNetwork size={15} weight="bold" />
                        <span>Share</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-5">
                <div className="flex items-center justify-between rounded-2xl bg-[#F7F3EC] px-4 py-3 dark:bg-[#12101D]">
                  <div>
                    <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
                      {entry.item.name}
                    </p>
                    <p className="text-xs text-[#615A52] dark:text-[#B8B0C4]">
                      {entry.item.wing}
                      {entry.item.batch ? ` - Batch ${entry.item.batch}` : ""}
                    </p>
                  </div>
                  <span className="font-mono text-2xl font-bold tabular-nums text-[#E55B3C] dark:text-[#F27A5E]">
                    {entry.item.points} pts
                  </span>
                </div>

                <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1">
                  {logs.length === 0 ? (
                    <p className="py-6 text-center text-sm text-[#7C756B] dark:text-[#9890A6]">
                      No individual point logs recorded yet.
                    </p>
                  ) : (
                    logs.map((log) => (
                      <div
                        key={log.id}
                        className="flex items-start justify-between gap-3 rounded-xl border border-[#EFE9DF] bg-white px-3.5 py-2.5 dark:border-white/10 dark:bg-[#12101D]"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]">
                            {log.reason}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-[#7C756B] dark:text-[#9890A6]">
                            {formatExactDate(log.createdAt)}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-[#1D7A46] dark:text-emerald-300">
                          {log.delta > 0 ? `+${log.delta}` : log.delta} pts
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
