"use client";

import Link from "next/link";
import { Command, LockKey, Sparkle } from "@phosphor-icons/react";
import { PixelsBrandMark } from "./PixelsBrandMark";
import { ThemeToggle } from "./ThemeToggle";

export function PublicHeader({ cycleTitle }: { cycleTitle: string }) {
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 rounded-2xl border border-[#EAE3D8] bg-white/90 px-4 shadow-[0_4px_20px_rgba(31,29,26,0.06)] backdrop-blur-md dark:border-white/10 dark:bg-[#1C192A]/90 sm:px-5">
        <div className="flex items-center gap-3">
          <PixelsBrandMark />
          <span className="hidden rounded-full border border-[#E55B3C]/25 bg-[#E55B3C]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#C94426] dark:text-[#F7967D] lg:inline-flex">
            {cycleTitle}
          </span>
        </div>

        <nav className="flex items-center gap-2 sm:gap-4">
          <div className="hidden items-center gap-4 text-sm font-semibold text-[#4A453E] dark:text-[#D4CEC4] md:flex">
            <a
              href="#standings"
              className="whitespace-nowrap transition-colors hover:text-[#1F1D1A] dark:hover:text-white"
            >
              Rangers
            </a>
            <a
              href="#buira"
              className="whitespace-nowrap transition-colors hover:text-[#1F1D1A] dark:hover:text-white"
            >
              Buira
            </a>
            <a
              href="#activity"
              className="whitespace-nowrap transition-colors hover:text-[#1F1D1A] dark:hover:text-white"
            >
              Activity
            </a>
          </div>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("pixels-open-studio"))}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3 text-xs font-semibold text-[#1F1D1A] transition-[transform,border-color] duration-150 ease-out hover:border-[#E55B3C] active:scale-[0.97] dark:border-white/10 dark:bg-[#262238] dark:text-[#F8F5EF]"
          >
            <Sparkle size={14} weight="fill" className="text-[#E55B3C]" />
            <span>Studio (50)</span>
          </button>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("pixels-open-palette"))}
            aria-label="Open Command Palette"
            className="hidden h-9 items-center gap-1 rounded-xl border border-[#E4DDD2] bg-white px-2.5 font-mono text-[11px] font-semibold text-[#615A52] transition-[transform,border-color] duration-150 hover:border-[#CFC5B6] active:scale-[0.97] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4] sm:inline-flex"
          >
            <Command size={13} />
            <span>K</span>
          </button>

          <ThemeToggle />
          <Link
            href="/admin"
            className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-t from-[#26231F] to-[#3B3732] px-3.5 text-xs font-semibold text-[#FAF7F2] shadow-sm transition-[transform,opacity] duration-150 ease-out hover:opacity-95 active:scale-[0.97] dark:from-[#E55B3C] dark:to-[#F07356] dark:text-white sm:text-sm"
          >
            <LockKey size={15} weight="bold" />
            <span className="hidden sm:inline">Admin Portal</span>
            <span className="sm:hidden">Admin</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
