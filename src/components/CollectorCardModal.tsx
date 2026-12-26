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
  FlipHorizontal,
  Lightning,
  Medal,
  ShareNetwork,
  Sparkle,
  X,
} from "@phosphor-icons/react";
import { computeEntryBadges } from "@/lib/badges";
import { useDesignStudio } from "@/lib/designStudio";
import { formatExactDate, getInitials } from "@/lib/format";
import type { BuiraEntry, PointLog, Ranger } from "@/lib/types";
import { buildMemberMatrix, getWingVisualMeta } from "@/lib/wingTheme";

export type SelectedShowcaseEntry =
  | { kind: "ranger"; item: Ranger; rank: number }
  | { kind: "buira"; item: BuiraEntry; rank: number };

type FoilSkin = "twilight" | "prism" | "gold" | "cyan";

const FOIL_SKINS: Array<{
  id: FoilSkin;
  label: string;
  swatch: string;
  bgClass: string;
  canvasStops: [string, string, string];
}> = [
  {
    id: "twilight",
    label: "Twilight",
    swatch: "#E55B3C",
    bgClass: "passion-hero-bg",
    canvasStops: ["#121024", "#28204B", "#EA7D58"],
  },
  {
    id: "prism",
    label: "Prism",
    swatch: "#A855F7",
    bgClass:
      "bg-gradient-to-br from-[#1E1038] via-[#4C1D95] to-[#DB2777]",
    canvasStops: ["#1E1038", "#4C1D95", "#DB2777"],
  },
  {
    id: "gold",
    label: "Obsidian Gold",
    swatch: "#F59E0B",
    bgClass:
      "bg-gradient-to-br from-[#141210] via-[#2D2312] to-[#B45309]",
    canvasStops: ["#141210", "#2D2312", "#D97706"],
  },
  {
    id: "cyan",
    label: "Vapor Cyan",
    swatch: "#06B6D4",
    bgClass:
      "bg-gradient-to-br from-[#0B192C] via-[#134E4A] to-[#0284C7]",
    canvasStops: ["#0B192C", "#134E4A", "#0284C7"],
  },
];

interface CollectorCardModalProps {
  entry: SelectedShowcaseEntry | null;
  cycleTitle: string;
  logs: PointLog[];
  cheersCount?: number;
  onCheer?: (id: string) => void;
  onPrevCard?: () => void;
  onNextCard?: () => void;
  onClose: () => void;
}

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
  onClose,
}: CollectorCardModalProps) {
  const shouldReduceMotion = useReducedMotion();
  const studio = useDesignStudio();
  const cardRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [activePanel, setActivePanel] = useState<"card" | "logs">("card");
  const [foilSkin, setFoilSkin] = useState<FoilSkin>("twilight");
  const [flipped, setFlipped] = useState(false);
  const [snapCount, setSnapCount] = useState(0);

  const activeSkinMeta =
    FOIL_SKINS.find((s) => s.id === foilSkin) ?? FOIL_SKINS[0];

  useEffect(() => {
    if (!entry) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowLeft" && onPrevCard) {
        onPrevCard();
      } else if (e.key === "ArrowRight" && onNextCard) {
        onNextCard();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [entry, onPrevCard, onNextCard]);

  // Motion values for GPU-only 3D tilt (zero React re-renders on pointer move)
  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);
  const smoothX = useSpring(pointerX, { stiffness: 220, damping: 24 });
  const smoothY = useSpring(pointerY, { stiffness: 220, damping: 24 });

  const tiltMaxX = studio.enhancedTilt ? 14 : 6;
  const tiltMaxY = studio.enhancedTilt ? 16 : 8;
  const rotateX = useTransform(smoothY, [0, 1], [tiltMaxX, -tiltMaxX]);
  const rotateY = useTransform(smoothX, [0, 1], [-tiltMaxY, tiltMaxY]);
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
    if (entry && onCheer) {
      onCheer(entry.item.id);
    }
    if (shouldReduceMotion) return;
    setSnapCount((c) => c + 1);
  }

  const earnedBadges = entry
    ? computeEntryBadges({
        id: entry.item.id,
        rank: entry.rank,
        points: entry.item.points,
        updatedAt: entry.item.updatedAt,
        logs,
        cheersCount,
        kind: entry.kind,
      })
    : [];

  async function handleDownloadPng() {
    if (!entry || downloading) return;
    setDownloading(true);

    try {
      const width = 1080;
      const height = 1350;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // 1. Selected Foil Skin backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, activeSkinMeta.canvasStops[0]);
      bgGrad.addColorStop(0.55, activeSkinMeta.canvasStops[1]);
      bgGrad.addColorStop(1, activeSkinMeta.canvasStops[2]);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Warm horizon sun glow
      const glow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.98,
        40,
        width * 0.5,
        height * 0.98,
        620
      );
      glow.addColorStop(0, "rgba(253, 198, 134, 0.72)");
      glow.addColorStop(0.55, "rgba(229, 91, 60, 0.25)");
      glow.addColorStop(1, "rgba(229, 91, 60, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Subtle stars
      const starCoords = [
        [140, 120, 2.5],
        [290, 80, 1.8],
        [490, 150, 2.2],
        [720, 95, 2.8],
        [890, 175, 2],
        [960, 290, 1.6],
        [185, 310, 1.8],
      ];
      for (const [sx, sy, sr] of starCoords) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
        ctx.fill();
      }

      // Top brand header with official Pixels emblem
      try {
        const logoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new window.Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = "/images/pixels-mark-white.png";
        });
        ctx.drawImage(logoImg, 84, 84, 48, 48);
        ctx.fillStyle = "#FBC59F";
        ctx.font = "600 26px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText("PIXELS CLUB - NIT AGARTALA", 148, 118);
      } catch {
        ctx.fillStyle = "#FBC59F";
        ctx.font = "600 26px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText("PIXELS CLUB - NIT AGARTALA", 84, 118);
      }

      ctx.fillStyle = "rgba(255,255,255,0.78)";
      ctx.font = "500 24px ui-monospace, SFMono-Regular, monospace";
      const cycleText = cycleTitle.toUpperCase();
      const cycleWidth = ctx.measureText(cycleText).width;
      ctx.fillText(cycleText, width - 84 - cycleWidth, 118);

      // Category Title
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "600 66px Georgia, serif";
      ctx.fillText(
        entry.kind === "buira" ? "Buira of the Month" : "Ranger of the Month",
        84,
        214
      );

      // Crisp White Passionfroot Showcase Card
      const cardX = 84;
      const cardY = 280;
      const cardW = width - 168;
      const cardH = 890;

      ctx.save();
      ctx.shadowColor = "rgba(18, 16, 36, 0.35)";
      ctx.shadowBlur = 50;
      ctx.shadowOffsetY = 24;
      drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 40);
      ctx.fillStyle = "#FDFBF7";
      ctx.fill();
      ctx.restore();

      // Card top pastel banner
      const topGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + 260);
      if (entry.kind === "buira") {
        topGrad.addColorStop(0, "#F1ECFF");
        topGrad.addColorStop(1, "#FFF1E8");
      } else {
        topGrad.addColorStop(0, "#FFF0E6");
        topGrad.addColorStop(1, "#F4F0FF");
      }
      ctx.save();
      drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 40);
      ctx.clip();
      ctx.fillStyle = topGrad;
      ctx.fillRect(cardX, cardY, cardW, 290);
      ctx.restore();

      // Rank pill
      const pillX = cardX + 56;
      const pillY = cardY + 56;
      drawRoundedRect(ctx, pillX, pillY, 220, 56, 28);
      ctx.fillStyle = entry.rank === 1 ? "#E55B3C" : "#1F1D1A";
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 24px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText(`RANK #${entry.rank}`, pillX + 42, pillY + 37);

      // Tier label on right
      const tier = getTierTitle(entry.kind, entry.rank, entry.item.points);
      ctx.fillStyle = "#615A52";
      ctx.font = "600 22px ui-monospace, SFMono-Regular, monospace";
      const tierW = ctx.measureText(tier).width;
      ctx.fillText(tier, cardX + cardW - 56 - tierW, pillY + 36);

      // Avatar circle
      const avX = cardX + 128;
      const avY = cardY + 250;
      ctx.beginPath();
      ctx.arc(avX, avY, 72, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#F4C4AD";
      ctx.stroke();

      ctx.fillStyle = "#C94426";
      ctx.font = "700 46px Georgia, serif";
      const initials = getInitials(entry.item.name);
      const initW = ctx.measureText(initials).width;
      ctx.fillText(initials, avX - initW / 2, avY + 16);

      // Member Name
      ctx.fillStyle = "#1F1D1A";
      ctx.font = "700 58px Georgia, serif";
      ctx.fillText(entry.item.name, cardX + 56, cardY + 410, cardW - 112);

      // Wing & Batch
      ctx.fillStyle = "#615A52";
      ctx.font = "600 30px system-ui, sans-serif";
      const subtitleLine = entry.item.batch
        ? `${entry.item.wing} Wing  -  Batch ${entry.item.batch}`
        : `${entry.item.wing} Wing`;
      ctx.fillText(subtitleLine, cardX + 56, cardY + 464, cardW - 112);

      // Score Box
      drawRoundedRect(ctx, cardX + 56, cardY + 520, cardW - 112, 170, 28);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#EAE3D8";
      ctx.stroke();

      ctx.fillStyle = "#7C756B";
      ctx.font = "600 22px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("OFFICIAL STANDING SCORE", cardX + 92, cardY + 572);

      ctx.fillStyle = "#E55B3C";
      ctx.font = "700 76px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText(`${entry.item.points} PTS`, cardX + 92, cardY + 654);

      // Highlight note / latest log
      const highlightText =
        entry.kind === "buira"
          ? entry.item.note
          : logs[0]?.reason ?? "Verified active contributor for Pixels Club";
      ctx.fillStyle = "#4A453E";
      ctx.font = "500 26px system-ui, sans-serif";
      const words = highlightText.split(" ");
      let line1 = "";
      let line2 = "";
      for (const word of words) {
        const test = line1 ? `${line1} ${word}` : word;
        if (ctx.measureText(test).width < cardW - 130 && !line2) {
          line1 = test;
        } else {
          const test2 = line2 ? `${line2} ${word}` : word;
          if (ctx.measureText(test2).width < cardW - 150) {
            line2 = test2;
          }
        }
      }
      ctx.fillText(line1, cardX + 56, cardY + 762);
      if (line2) {
        ctx.fillText(line2, cardX + 56, cardY + 802);
      }

      // Footer
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.font = "600 24px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("rotm.pixelsnita.in", 84, height - 74);

      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      const slug = entry.item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      a.href = url;
      a.download = `pixels-${entry.kind}-${slug}.png`;
      a.click();
    } finally {
      setDownloading(false);
    }
  }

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
            {/* Modal Top Controls */}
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
                {/* Foil Skin Selector & Flip Button */}
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {FOIL_SKINS.map((skin) => (
                      <button
                        key={skin.id}
                        type="button"
                        onClick={() => setFoilSkin(skin.id)}
                        className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 font-mono text-[10px] font-semibold transition-colors ${
                          foilSkin === skin.id
                            ? "border-[#1F1D1A] bg-[#1F1D1A] text-white dark:border-white dark:bg-white dark:text-[#1F1D1A]"
                            : "border-[#E4DDD2] bg-white text-[#615A52] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4]"
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: skin.swatch }}
                        />
                        <span>{skin.label}</span>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setFlipped((f) => !f)}
                    className="inline-flex h-7 items-center gap-1 rounded-full border border-[#E4DDD2] bg-white px-2.5 font-mono text-[10px] font-bold text-[#1F1D1A] transition-colors hover:border-[#E55B3C] dark:border-white/10 dark:bg-[#262238] dark:text-[#F8F5EF]"
                  >
                    <FlipHorizontal size={12} weight="bold" />
                    <span>{flipped ? "Front" : "Flip Back"}</span>
                  </button>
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
                    className={`${activeSkinMeta.bgClass} relative overflow-hidden rounded-3xl border border-white/20 p-6 text-white shadow-[0_24px_50px_rgba(18,16,36,0.38)]`}
                  >
                    {/* Dynamic pointer holographic sheen */}
                    {!shouldReduceMotion ? (
                      <motion.div
                        aria-hidden="true"
                        style={{ background: glareBackground }}
                        className="pointer-events-none absolute inset-0 z-10"
                      />
                    ) : null}

                    {/* Rainbow prism foil shimmer */}
                    {foilSkin === "prism" ? (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-tr from-cyan-400/15 via-fuchsia-400/15 to-amber-300/15 mix-blend-color-dodge"
                      />
                    ) : null}

                    {/* Shutter flash celebration pulse */}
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
                        <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FBC59F]">
                          <NextImage
                            src="/images/pixels-mark-white.png"
                            alt="Pixels Club"
                            width={18}
                            height={18}
                            className="h-[18px] w-[18px] object-contain"
                          />
                          <span>Pixels Club NITA</span>
                        </span>
                        <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-white backdrop-blur-sm">
                          {cycleTitle}
                        </span>
                      </div>

                      {flipped ? (
                        <div className="mt-5 rounded-2xl border border-white/20 bg-[#121024]/85 p-5 text-white backdrop-blur-md">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <p className="font-mono text-[10px] uppercase tracking-widest text-[#FBC59F]">
                                Member Dossier · #PX-{String(entry.rank).padStart(3, "0")}
                              </p>
                              <h3 className="mt-1 font-[family-name:var(--font-display)] text-xl font-bold">
                                {entry.item.name}
                              </h3>
                              <p className="font-mono text-[11px] text-white/75">
                                {getWingVisualMeta(entry.item.wing).exifTag}
                              </p>
                            </div>
                            {/* Deterministic 7x7 Member Matrix */}
                            <div
                              aria-label="Member geometric matrix"
                              className="grid grid-cols-7 gap-0.5 rounded-xl bg-white p-1.5"
                            >
                              {buildMemberMatrix(entry.item.id).flatMap((row, rIdx) =>
                                row.map((on, cIdx) => (
                                  <span
                                    key={`${rIdx}-${cIdx}`}
                                    className={`h-1.5 w-1.5 rounded-[1px] ${
                                      on ? "bg-[#16132B]" : "bg-transparent"
                                    }`}
                                  />
                                ))
                              )}
                            </div>
                          </div>

                          <div className="mt-4 grid grid-cols-3 gap-2">
                            <div className="rounded-xl bg-white/10 p-2.5">
                              <p className="font-mono text-[9px] uppercase text-white/65">
                                Drops
                              </p>
                              <p className="mt-0.5 font-mono text-lg font-bold">
                                {logs.length}
                              </p>
                            </div>
                            <div className="rounded-xl bg-white/10 p-2.5">
                              <p className="font-mono text-[9px] uppercase text-white/65">
                                Peak Award
                              </p>
                              <p className="mt-0.5 font-mono text-lg font-bold text-[#FBC59F]">
                                +{Math.max(0, ...logs.map((l) => l.delta))}
                              </p>
                            </div>
                            <div className="rounded-xl bg-white/10 p-2.5">
                              <p className="font-mono text-[9px] uppercase text-white/65">
                                Cheers
                              </p>
                              <p className="mt-0.5 font-mono text-lg font-bold">
                                {cheersCount}
                              </p>
                            </div>
                          </div>

                          <p className="mt-4 font-mono text-[10px] leading-relaxed text-white/70">
                            Verified Pixels Club NIT Agartala collectible card. Use ← / → arrows to cycle members.
                          </p>
                        </div>
                      ) : (
                        /* Inner Frosted / Cream Foil Identity */
                        <div className="mt-5 rounded-2xl border border-white/20 bg-white/95 p-5 text-[#1F1D1A] shadow-lg backdrop-blur-md">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-bold text-white ${
                              entry.rank === 1
                                ? "bg-[#E55B3C]"
                                : "bg-[#1F1D1A]"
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
                          <span className="font-mono text-[11px] font-semibold text-[#615A52]">
                            {getTierTitle(
                              entry.kind,
                              entry.rank,
                              entry.item.points
                            )}
                          </span>
                        </div>

                        <div className="mt-5 flex items-center gap-4">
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

                        <div className="mt-5 flex items-end justify-between rounded-xl border border-[#EAE3D8] bg-[#FAF7F2] px-4 py-3">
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
                            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 font-mono text-[11px] font-semibold text-[#4A453E] ring-1 ring-[#E4DDD2] transition-transform hover:ring-[#E55B3C]/50 active:scale-[0.96]"
                          >
                            <Camera size={13} weight="bold" className="text-[#E55B3C]" />
                            <span>Snap {cheersCount > 0 ? `· ${cheersCount}` : ""}</span>
                          </button>
                        </div>

                        {earnedBadges.length > 0 ? (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {earnedBadges.map((b) => (
                              <span
                                key={b.id}
                                title={b.description}
                                className="rounded-full border border-[#EAE3D8] bg-[#FAF7F2] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#4A453E]"
                              >
                                {b.label}
                              </span>
                            ))}
                          </div>
                        ) : null}

                        <p className="mt-3.5 text-xs leading-relaxed text-[#4A453E]">
                          {entry.kind === "buira"
                            ? entry.item.note
                            : logs[0]?.reason ??
                              "Active Pixels Club contributor this cycle."}
                        </p>
                      </div>
                      )}
                    </div>
                  </motion.div>
                </div>

                <p className="mt-3 text-center font-mono text-[11px] text-[#7C756B] dark:text-[#9890A6]">
                  Move cursor across card to tilt - Download PNG to share on
                  Instagram Stories
                </p>

                {/* Action Row */}
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={() => void handleDownloadPng()}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-t from-[#26231F] to-[#3B3732] px-4 text-sm font-semibold text-[#FAF7F2] shadow-sm transition-[transform,opacity] duration-150 ease-out hover:opacity-95 active:scale-[0.98] disabled:opacity-50 dark:from-[#E55B3C] dark:to-[#F07356] dark:text-white"
                  >
                    <DownloadSimple size={16} weight="bold" />
                    <span>
                      {downloading ? "Rendering PNG..." : "Download Story PNG"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyShareLink()}
                    className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#E4DDD2] bg-white px-4 text-sm font-semibold text-[#1F1D1A] transition-[transform,background-color] duration-150 ease-out hover:bg-[#FAF7F2] active:scale-[0.98] dark:border-white/15 dark:bg-[#262238] dark:text-[#F8F5EF]"
                  >
                    {copied ? (
                      <>
                        <Check size={16} weight="bold" className="text-[#1D7A46]" />
                        <span>Link Copied</span>
                      </>
                    ) : (
                      <>
                        <ShareNetwork size={16} weight="bold" />
                        <span>Copy Link</span>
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
