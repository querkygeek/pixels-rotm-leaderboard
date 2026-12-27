"use client";

import { useMemo, useState } from "react";
import { ChartLineUp } from "@phosphor-icons/react";
import type { PointLog, Ranger } from "@/lib/types";

interface RaceTrajectoryChartProps {
  rangers: Array<Ranger & { rank: number }>;
  logs: PointLog[];
}

const SERIES_COLORS = [
  "#E55B3C",
  "#4B3FA3",
  "#1D9A6C",
  "#D9822B",
  "#3B82F6",
] as const;

export function RaceTrajectoryChart({ rangers, logs }: RaceTrajectoryChartProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const chartData = useMemo(() => {
    const contenders = rangers.slice(0, 5);
    if (contenders.length === 0) return null;

    const relevantIds = new Set(contenders.map((r) => r.id));
    // Oldest-first timeline of events affecting top 5
    const timelineLogs = [...logs]
      .filter((l) => relevantIds.has(l.rangerId) && l.delta !== 0)
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));

    // Reconstruct starting baseline by subtracting known recent deltas from current points
    const deltaSums = new Map<string, number>();
    for (const l of timelineLogs) {
      deltaSums.set(l.rangerId, (deltaSums.get(l.rangerId) ?? 0) + l.delta);
    }

    const running = new Map<string, number>();
    for (const r of contenders) {
      const base = Math.max(0, r.points - (deltaSums.get(r.id) ?? 0));
      running.set(r.id, base);
    }

    const stepCount = Math.max(1, timelineLogs.length);
    const series = contenders.map((r, idx) => {
      const pts: number[] = [running.get(r.id) ?? 0];
      let current = running.get(r.id) ?? 0;
      for (const l of timelineLogs) {
        if (l.rangerId === r.id) {
          current = Math.max(0, current + l.delta);
        }
        pts.push(current);
      }
      // Ensure final point matches live current points exactly
      pts[pts.length - 1] = r.points;
      return {
        ranger: r,
        color: SERIES_COLORS[idx % SERIES_COLORS.length],
        points: pts,
      };
    });

    const maxScore = Math.max(
      50,
      ...series.flatMap((s) => s.points)
    );

    return {
      series,
      stepCount,
      maxScore,
      timelineLogs,
    };
  }, [rangers, logs]);

  if (!chartData || chartData.series.length === 0) return null;

  const svgW = 680;
  const svgH = 210;
  const padX = 28;
  const padY = 20;
  const innerW = svgW - padX * 2;
  const innerH = svgH - padY * 2;

  const toX = (stepIdx: number, totalSteps: number) =>
    padX + (totalSteps <= 1 ? innerW : (stepIdx / totalSteps) * innerW);
  const toY = (val: number) =>
    padY + innerH - (val / chartData.maxScore) * innerH;

  return (
    <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12">
      <div className="passion-card-shadow rounded-3xl border border-[#EAE3D8] bg-white p-4 dark:border-white/10 dark:bg-[#1E1B2C] sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFEAFD] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#4B3FA3] dark:bg-[#2D274A] dark:text-[#C9C2FF]">
              <ChartLineUp size={13} weight="bold" />
              <span>Momentum Velocity</span>
            </span>
            <h2 className="mt-2.5 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#1F1D1A] dark:text-[#F8F5EF] sm:text-3xl">
              Top 5 Points Race
            </h2>
            <p className="mt-1 text-sm text-[#615A52] dark:text-[#B8B0C4]">
              Cumulative point progression across logged awards this cycle.
            </p>
          </div>

          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {chartData.series.map((s) => {
              const active = hoveredId === null || hoveredId === s.ranger.id;
              return (
                <button
                  key={s.ranger.id}
                  type="button"
                  onMouseEnter={() => setHoveredId(s.ranger.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() =>
                    setHoveredId((prev) =>
                      prev === s.ranger.id ? null : s.ranger.id
                    )
                  }
                  className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition-opacity sm:h-8 ${
                    active ? "opacity-100" : "opacity-40"
                  } border-[#EAE3D8] bg-[#FAF7F2] text-[#1F1D1A] dark:border-white/10 dark:bg-[#151221] dark:text-[#F8F5EF]`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  <span>{s.ranger.name.split(" ")[0]}</span>
                  <span className="font-mono text-[11px] text-[#7C756B]">
                    {s.ranger.points}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 overflow-hidden rounded-2xl border border-[#EFE9DF] bg-[#FDFBF7] p-3 dark:border-white/10 dark:bg-[#151221]">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="h-48 w-full sm:h-56"
            role="img"
            aria-label="Top 5 Rangers points race chart"
          >
            {/* Horizontal grid lines */}
            {[0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = padY + innerH * (1 - ratio);
              const val = Math.round(chartData.maxScore * ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={padX}
                    y1={y}
                    x2={svgW - padX}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity={0.08}
                    strokeDasharray="4 4"
                  />
                  <text
                    x={4}
                    y={y + 3}
                    fontSize={9}
                    fill="currentColor"
                    opacity={0.45}
                    fontFamily="monospace"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Series paths */}
            {chartData.series.map((s) => {
              const totalSteps = s.points.length - 1;
              const d = s.points
                .map((val, i) => {
                  const x = toX(i, totalSteps);
                  const y = toY(val);
                  return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
                })
                .join(" ");

              const isHighlighted =
                hoveredId === null || hoveredId === s.ranger.id;
              const lastX = toX(totalSteps, totalSteps);
              const lastY = toY(s.points[totalSteps]);

              return (
                <g
                  key={s.ranger.id}
                  opacity={isHighlighted ? 1 : 0.16}
                  className="transition-opacity duration-150"
                >
                  <path
                    d={d}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={hoveredId === s.ranger.id ? 3.5 : 2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx={lastX}
                    cy={lastY}
                    r={hoveredId === s.ranger.id ? 5.5 : 4}
                    fill={s.color}
                  />
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </section>
  );
}
