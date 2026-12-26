"use client";

import { useEffect, useState } from "react";

export function TornPaperEdge({
  flip = false,
  className = "",
}: {
  flip?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 1200 32"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none block h-5 w-full sm:h-7 ${
        flip ? "rotate-180" : ""
      } ${className}`}
    >
      <path
        fill="currentColor"
        d="M0,32 L0,18 L38,14 L74,21 L118,11 L162,19 L208,9 L254,18 L298,12 L346,22 L392,10 L440,17 L486,8 L534,20 L582,11 L628,19 L676,9 L724,18 L772,13 L820,22 L866,10 L914,18 L962,9 L1010,20 L1056,12 L1104,19 L1152,11 L1200,17 L1200,32 Z"
      />
    </svg>
  );
}

/** Jagged polygonal zine wire outline behind featured cards (inspired by End Speciesism) */
export function JaggedCutoutOutline({
  tone = "white",
}: {
  tone?: "white" | "coral";
}) {
  const stroke =
    tone === "coral" ? "rgba(229, 91, 60, 0.72)" : "rgba(255, 255, 255, 0.52)";

  return (
    <svg
      viewBox="0 0 400 260"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute -inset-2.5 h-[calc(100%+20px)] w-[calc(100%+20px)]"
    >
      <polygon
        fill="none"
        stroke={stroke}
        strokeWidth="1.6"
        points="8,14 96,4 206,10 318,3 392,15 397,128 389,248 292,256 176,249 78,257 5,244 2,132"
      />
    </svg>
  );
}

/** Live tabular clock ticking seconds in Space/JetBrains Mono */
export function LiveCycleClock({ cycleTitle }: { cycleTitle: string }) {
  const [timeText, setTimeText] = useState<string | null>(null);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setTimeText(
        now.toLocaleTimeString("en-IN", {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };
    const init = setTimeout(update, 0);
    const interval = setInterval(update, 1000);
    return () => {
      clearTimeout(init);
      clearInterval(interval);
    };
  }, []);

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/25 px-3 py-1 font-mono text-[11px] font-semibold tabular-nums text-[#FBC59F] backdrop-blur-sm">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
      <span>{cycleTitle}</span>
      <span className="text-white/40">·</span>
      <span className="text-white">{timeText ?? "LIVE"}</span>
    </span>
  );
}
