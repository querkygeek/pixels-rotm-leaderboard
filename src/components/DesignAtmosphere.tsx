"use client";

import { useEffect, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react";
import { ArrowUp } from "@phosphor-icons/react";
import {
  applyStudioToDocument,
  useDesignStudio,
} from "@/lib/designStudio";

export function DesignAtmosphere() {
  const studio = useDesignStudio();
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
  });

  const [showBackToTop, setShowBackToTop] = useState(false);

  // Cursor ambient spotlight (GPU-only motion values)
  const mouseX = useMotionValue(-400);
  const mouseY = useMotionValue(-400);
  const spotlightBg = useMotionTemplate`radial-gradient(360px circle at ${mouseX}px ${mouseY}px, rgba(229, 91, 60, 0.08), transparent 75%)`;

  useEffect(() => {
    applyStudioToDocument(studio);
  }, [studio]);

  useEffect(() => {
    const unsubscribe = scrollYProgress.on("change", (val) => {
      setShowBackToTop(val > 0.16);
    });
    return () => unsubscribe();
  }, [scrollYProgress]);

  useEffect(() => {
    if (shouldReduceMotion) return;
    function onPointerMove(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    }
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, [mouseX, mouseY, shouldReduceMotion]);

  return (
    <>
      {/* 1. Top Scroll Progress Hairline */}
      <motion.div
        aria-hidden="true"
        className="no-print pointer-events-none fixed left-0 right-0 top-0 z-50 h-[3px] origin-left bg-gradient-to-r from-[#E55B3C] via-[#FBC59F] to-[#4B3FA3]"
        style={{ scaleX: smoothProgress }}
      />

      {/* 2. Cursor Golden-Hour Ambient Spotlight */}
      {!shouldReduceMotion ? (
        <motion.div
          aria-hidden="true"
          className="no-print pointer-events-none fixed inset-0 z-30 hidden md:block"
          style={{ background: spotlightBg }}
        />
      ) : null}

      {/* 3. Subtle Analog Film Grain Overlay */}
      {studio.filmGrain ? (
        <div
          aria-hidden="true"
          className="no-print pointer-events-none fixed inset-0 z-30 opacity-[0.025] mix-blend-multiply dark:opacity-[0.04] dark:mix-blend-screen"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />
      ) : null}

      {/* 4. Ambient Aurora Bokeh Orbs */}
      {studio.auroraParticles && !shouldReduceMotion ? (
        <div
          aria-hidden="true"
          className="no-print pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-[#E55B3C]/10 blur-3xl dark:bg-[#E55B3C]/12" />
          <div className="absolute -right-24 top-2/3 h-80 w-80 rounded-full bg-[#4B3FA3]/10 blur-3xl dark:bg-[#7C3AED]/15" />
        </div>
      ) : null}

      {/* 5. Optional 35mm CRT Scanlines */}
      {studio.scanlines ? (
        <div
          aria-hidden="true"
          className="pixels-scanlines no-print pointer-events-none fixed inset-0 z-40"
        />
      ) : null}

      {/* 6. Photographer Rule-of-Thirds Viewfinder Grid Overlay */}
      {studio.viewfinderGrid ? (
        <div
          aria-hidden="true"
          className="no-print pointer-events-none fixed inset-0 z-40"
        >
          <div className="absolute bottom-0 left-1/3 top-0 w-px bg-[#E55B3C]/25" />
          <div className="absolute bottom-0 left-2/3 top-0 w-px bg-[#E55B3C]/25" />
          <div className="absolute left-0 right-0 top-1/3 h-px bg-[#E55B3C]/25" />
          <div className="absolute left-0 right-0 top-2/3 h-px bg-[#E55B3C]/25" />
          {/* Center AF Reticle */}
          <div className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-[#E55B3C]/45" />
          <span className="absolute left-5 top-20 rounded bg-black/70 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-400">
            AF-C · 3:2 VIEWFINDER
          </span>
        </div>
      ) : null}

      {/* 7. Floating Back-to-Top Shutter Pill */}
      {showBackToTop ? (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Scroll back to top"
          className="no-print fixed bottom-3 left-3 z-40 inline-flex h-10 items-center gap-2 rounded-full border border-[#E4DDD2] bg-white/95 px-3.5 font-mono text-xs font-bold text-[#1F1D1A] shadow-lg backdrop-blur-md transition-transform hover:-translate-y-0.5 active:scale-[0.96] dark:border-white/15 dark:bg-[#1E1B2C]/95 dark:text-[#F8F5EF] sm:bottom-5 sm:left-5"
        >
          <ArrowUp size={14} weight="bold" className="text-[#E55B3C]" />
          <span className="hidden sm:inline">Top</span>
        </button>
      ) : null}
    </>
  );
}
