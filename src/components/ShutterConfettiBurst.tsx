"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  rotate: number;
}

const COLORS = ["#E55B3C", "#FBC59F", "#4B3FA3", "#249A58", "#F59E0B"];

function buildParticles(seed: number): Particle[] {
  return Array.from({ length: 36 }, (_, idx) => {
    const angle = (idx / 36) * Math.PI * 2 + (seed % 5) * 0.2;
    const speed = 120 + ((idx * 37 + seed * 19) % 240);
    return {
      id: idx,
      x: 50 + ((idx % 7) - 3) * 4,
      y: 35,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 90,
      color: COLORS[idx % COLORS.length],
      size: 6 + (idx % 6),
      rotate: (idx * 45) % 360,
    };
  });
}

export function ShutterConfettiBurst({ burstKey }: { burstKey: number }) {
  const shouldReduceMotion = useReducedMotion();
  const [visibleKey, setVisibleKey] = useState(0);

  useEffect(() => {
    if (burstKey === 0) return;
    const showTimer = setTimeout(() => setVisibleKey(burstKey), 0);
    const hideTimer = setTimeout(() => setVisibleKey(0), 1400);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, [burstKey]);

  if (visibleKey === 0) return null;

  const particles = buildParticles(visibleKey);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
      aria-hidden="true"
    >
      {/* Subtle camera shutter flash */}
      {!shouldReduceMotion ? (
        <motion.div
          key={`flash-${visibleKey}`}
          initial={{ opacity: 0.45 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.38, ease: "easeOut" }}
          className="absolute inset-0 bg-[#FFF5E8]"
        />
      ) : null}

      {!shouldReduceMotion
        ? particles.map((p) => (
            <motion.span
              key={`${visibleKey}-${p.id}`}
              initial={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                opacity: 1,
                scale: 1,
                rotate: 0,
              }}
              animate={{
                left: `calc(${p.x}% + ${p.vx}px)`,
                top: `calc(${p.y}% + ${p.vy + 220}px)`,
                opacity: 0,
                scale: 0.6,
                rotate: p.rotate + 180,
              }}
              transition={{ duration: 1.25, ease: "easeOut" }}
              style={{
                position: "absolute",
                width: p.size,
                height: p.size,
                borderRadius: p.id % 2 === 0 ? "9999px" : "2px",
                backgroundColor: p.color,
              }}
            />
          ))
        : null}
    </div>
  );
}
