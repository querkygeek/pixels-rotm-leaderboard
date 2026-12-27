"use client";

import Image from "next/image";
import Link from "next/link";

export function PixelsBrandMark() {
  return (
    <Link
      href="/"
      className="group inline-flex items-center gap-2.5 focus:outline-none"
    >
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FAF7F2] p-1 shadow-sm ring-1 ring-black/10 transition-transform duration-200 ease-out group-hover:scale-105 group-active:scale-[0.97] dark:bg-[#262238] dark:ring-white/15">
        <Image
          src="/images/pixels-mark-dark.png"
          alt="Pixels Club Logo"
          width={28}
          height={28}
          className="h-7 w-7 object-contain dark:hidden"
          priority
        />
        <Image
          src="/images/pixels-mark-white.png"
          alt="Pixels Club Logo"
          width={28}
          height={28}
          className="hidden h-7 w-7 object-contain dark:block"
          priority
        />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-[family-name:var(--font-display)] text-base font-bold tracking-tight text-[#1F1D1A] dark:text-[#F8F5EF]">
          pixels
        </span>
        <span className="mt-0.5 whitespace-nowrap font-mono text-[10px] font-medium text-[#7C756B] dark:text-[#9890A6]">
          NIT Agartala
        </span>
      </span>
    </Link>
  );
}
