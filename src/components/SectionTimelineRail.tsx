"use client";

import { useEffect, useState } from "react";

interface TimelineStop {
  id: string;
  label: string;
}

const CHAPTER_STOPS: TimelineStop[] = [
  { id: "hero-spotlight", label: "Spotlight" },
  { id: "wing-war", label: "Wing War" },
  { id: "contact-sheet", label: "Contact Sheet" },
  { id: "standings", label: "Standings" },
  { id: "buira", label: "Buira" },
  { id: "activity", label: "35mm Logs" },
];

export function SectionTimelineRail() {
  const [activeId, setActiveId] = useState<string>(CHAPTER_STOPS[0].id);

  useEffect(() => {
    const elements = CHAPTER_STOPS.map((stop) =>
      document.getElementById(stop.id)
    ).filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-25% 0px -45% 0px",
        threshold: [0.1, 0.35, 0.65],
      }
    );

    for (const el of elements) {
      observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <aside
      aria-label="Page chapter timeline"
      className="no-print fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 xl:flex"
    >
      <div className="relative flex flex-col items-end gap-4 py-2">
        {/* Vertical track line */}
        <span
          aria-hidden="true"
          className="absolute bottom-3 right-[5px] top-3 w-px bg-[#1F1D1A]/15 dark:bg-white/20"
        />

        {CHAPTER_STOPS.map((stop) => {
          const isActive = activeId === stop.id;
          return (
            <button
              key={stop.id}
              type="button"
              onClick={() =>
                document
                  .getElementById(stop.id)
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              className="group relative flex items-center gap-2.5 focus:outline-none"
            >
              <span
                className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold tracking-wide transition-all duration-200 ${
                  isActive
                    ? "translate-x-0 bg-[#1F1D1A] text-white opacity-100 shadow-sm dark:bg-[#E55B3C]"
                    : "translate-x-1 bg-white/90 text-[#4A453E] opacity-0 ring-1 ring-[#E4DDD2] group-hover:translate-x-0 group-hover:opacity-100 dark:bg-[#1E1B2C]/90 dark:text-[#D4CEC4] dark:ring-white/15"
                }`}
              >
                {stop.label}
              </span>
              <span
                className={`relative z-10 h-[11px] w-[11px] rounded-[2px] border transition-all duration-200 ${
                  isActive
                    ? "scale-125 border-[#E55B3C] bg-[#E55B3C] shadow-[0_0_10px_rgba(229,91,60,0.65)]"
                    : "border-[#9890A6] bg-[#FDFBF7] group-hover:border-[#E55B3C] dark:bg-[#12101A]"
                }`}
              />
            </button>
          );
        })}
      </div>
    </aside>
  );
}
