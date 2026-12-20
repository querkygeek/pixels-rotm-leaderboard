"use client";

import Link from "next/link";
import { Aperture } from "@phosphor-icons/react";

export function PixelsBrandMark() {
  return (
    <Link
      href="/"
      className="group inline-flex items-center gap-3 focus:outline-none"
    >
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500 text-zinc-950 shadow-sm transition-transform duration-200 ease-out group-hover:rotate-12 group-active:scale-[0.97]">
        <Aperture size={20} weight="bold" />
      </span>
      <span className="flex flex-col leading-tight">
        <span className="font-[family-name:var(--font-display)] text-sm font-bold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-base">
          Pixels Club
        </span>
        <span className="font-mono text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
          NIT Agartala
        </span>
      </span>
    </Link>
  );
}
