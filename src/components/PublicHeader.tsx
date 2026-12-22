"use client";

import Link from "next/link";
import { LockKey } from "@phosphor-icons/react";
import { PixelsBrandMark } from "./PixelsBrandMark";
import { ThemeToggle } from "./ThemeToggle";

export function PublicHeader({ cycleTitle }: { cycleTitle: string }) {
  return (
    <header className="sticky top-0 z-40 h-16 border-b border-zinc-900/10 bg-stone-100/85 backdrop-blur-md dark:border-white/10 dark:bg-zinc-950/85">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4">
          <PixelsBrandMark />
          <span className="hidden rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono text-xs font-medium text-amber-700 dark:text-amber-300 sm:inline-flex">
            {cycleTitle}
          </span>
        </div>

        <nav className="flex items-center gap-2.5 sm:gap-5">
          <div className="hidden items-center gap-5 text-sm font-medium text-zinc-600 dark:text-zinc-300 md:flex">
            <a
              href="#standings"
              className="whitespace-nowrap transition-colors hover:text-zinc-950 dark:hover:text-white"
            >
              Rangers
            </a>
            <a
              href="#buira"
              className="whitespace-nowrap transition-colors hover:text-zinc-950 dark:hover:text-white"
            >
              Buira
            </a>
            <a
              href="#activity"
              className="whitespace-nowrap transition-colors hover:text-zinc-950 dark:hover:text-white"
            >
              Activity
            </a>
          </div>
          <ThemeToggle />
          <Link
            href="/admin"
            className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg bg-zinc-950 px-3.5 text-sm font-semibold text-zinc-50 transition-[transform,background-color] duration-150 ease-out hover:bg-zinc-800 active:scale-[0.97] dark:bg-amber-500 dark:text-zinc-950 dark:hover:bg-amber-400"
          >
            <LockKey size={16} weight="bold" />
            <span>Admin Portal</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
