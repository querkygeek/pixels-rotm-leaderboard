"use client";

import { useMemo, useState } from "react";
import { Command, MagnifyingGlass, X } from "@phosphor-icons/react";
import type { LeaderboardSnapshot } from "@/lib/types";

export interface PaletteAction {
  id: string;
  label: string;
  category: string;
  onRun: () => void;
}

export function CommandPaletteModal({
  open,
  onClose,
  snapshot,
  actions,
  onSelectMember,
}: {
  open: boolean;
  onClose: () => void;
  snapshot: LeaderboardSnapshot;
  actions: PaletteAction[];
  onSelectMember: (kind: "ranger" | "buira", id: string) => void;
}) {
  const [query, setQuery] = useState("");

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const memberActions: PaletteAction[] = [
      ...snapshot.rangers.map((r, i) => ({
        id: `member-r-${r.id}`,
        label: `Open Ranger Card: #${i + 1} ${r.name} (${r.points} pts)`,
        category: "Rangers",
        onRun: () => onSelectMember("ranger", r.id),
      })),
      ...(snapshot.buiras ?? []).map((b, i) => ({
        id: `member-b-${b.id}`,
        label: `Open Buira Card: #${i + 1} ${b.name} (${b.points} pts)`,
        category: "Buiras",
        onRun: () => onSelectMember("buira", b.id),
      })),
    ];
    const combined = [...actions, ...memberActions];
    if (!q) return combined.slice(0, 18);
    return combined
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      )
      .slice(0, 20);
  }, [query, actions, snapshot.rangers, snapshot.buiras, onSelectMember]);

  if (!open) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-start justify-center bg-[#16132B]/65 p-4 pt-20 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="w-full max-w-xl overflow-hidden rounded-3xl border border-[#EAE3D8] bg-white shadow-2xl dark:border-white/15 dark:bg-[#1A1727]"
      >
        <div className="flex items-center gap-3 border-b border-[#EFE9DF] px-4 py-3 dark:border-white/10">
          <MagnifyingGlass size={18} className="text-[#7C756B]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Rangers, Buiras, or any of the 50 Studio features..."
            className="h-9 flex-1 bg-transparent text-sm text-[#1F1D1A] placeholder:text-[#7C756B] focus:outline-none dark:text-[#F8F5EF]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#E4DDD2] text-[#615A52] dark:border-white/10 dark:text-[#B8B0C4]"
          >
            <X size={13} />
          </button>
        </div>

        <div className="max-h-80 space-y-1 overflow-y-auto p-3">
          {items.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#7C756B]">
              No matching commands or members found.
            </p>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  item.onRun();
                  onClose();
                }}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition-colors hover:bg-[#FAF7F2] dark:hover:bg-white/5"
              >
                <span className="font-medium text-[#1F1D1A] dark:text-[#F8F5EF]">
                  {item.label}
                </span>
                <span className="shrink-0 rounded-full bg-[#F3EFE8] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#615A52] dark:bg-white/10 dark:text-[#D4CEC4]">
                  {item.category}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#EFE9DF] bg-[#FAF7F2] px-4 py-2 font-mono text-[11px] text-[#7C756B] dark:border-white/10 dark:bg-[#12101D] dark:text-[#9890A6]">
          <span className="inline-flex items-center gap-1">
            <Command size={12} />
            <span>K to toggle</span>
          </span>
          <span>Shortcuts: / search, V viewfinder, K kiosk, ? help</span>
        </div>
      </div>
    </div>
  );
}
