"use client";

import Link from "next/link";
import { Aperture } from "@phosphor-icons/react";

export function PixelsBrandMark() {
  return (
    <Link
      href="/"
      className="group inline-flex items-center gap-2.5 focus:outline-none"
    >
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-[#E55B3C] to-[#F59E6C] text-white shadow-sm transition-transform duration-200 ease-out group-hover:rotate-12 group-active:scale-[0.97]">
        <Aperture size={18} weight="bold" />
      </span>
      <span className="flex items-baseline gap-2 leading-none">
        <span className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[#1F1D1A] dark:text-[#F8F5EF]">
          pixels
        </span>
        <span className="hidden font-mono text-[11px] font-medium text-[#7C756B] dark:text-[#9890A6] sm:inline">
          NIT Agartala
        </span>
      </span>
    </Link>
  );
}
