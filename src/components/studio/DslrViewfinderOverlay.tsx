"use client";

export function DslrViewfinderOverlay({
  enabled,
  rangerCount,
  totalPoints,
  lutName,
}: {
  enabled: boolean;
  rangerCount: number;
  totalPoints: number;
  lutName: string;
}) {
  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[55] select-none"
    >
      {/* Rule of Thirds Grid */}
      <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
        <div className="border-r border-b border-white/15" />
        <div className="border-r border-b border-white/15" />
        <div className="border-b border-white/15" />
        <div className="border-r border-b border-white/15" />
        <div className="border-r border-b border-white/15" />
        <div className="border-b border-white/15" />
        <div className="border-r border-white/15" />
        <div className="border-r border-white/15" />
        <div />
      </div>

      {/* Center AF Focus Reticle */}
      <div className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-[#E55B3C]/70">
        <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E55B3C]" />
      </div>

      {/* Bottom Camera Telemetry Bar */}
      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-4 rounded-full border border-white/20 bg-[#121024]/85 px-4 py-1.5 font-mono text-[11px] font-semibold text-white shadow-lg backdrop-blur-md">
        <span className="text-[#E55B3C]">REC</span>
        <span>1/250s</span>
        <span>f/1.8</span>
        <span>ISO 400</span>
        <span className="hidden sm:inline">LUT: {lutName}</span>
        <span>
          [{rangerCount} RNG / {totalPoints} PTS]
        </span>
      </div>
    </div>
  );
}
