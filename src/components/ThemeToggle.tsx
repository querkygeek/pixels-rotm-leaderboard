"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "@phosphor-icons/react";

function subscribe(callback: () => void) {
  window.addEventListener("pixels-theme-change", callback);
  return () => window.removeEventListener("pixels-theme-change", callback);
}

function getSnapshot(): "dark" | "light" {
  return document.documentElement.classList.contains("dark")
    ? "dark"
    : "light";
}

function getServerSnapshot(): "dark" | "light" {
  return "dark";
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    if (next === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    try {
      localStorage.setItem("pixels-theme", next);
    } catch {
      // ignore storage quota errors
    }
    window.dispatchEvent(new Event("pixels-theme-change"));
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-300/80 bg-white/80 text-zinc-700 transition-[transform,background-color,border-color] duration-150 ease-out hover:border-amber-500/50 hover:text-zinc-950 active:scale-[0.97] dark:border-white/10 dark:bg-zinc-900/80 dark:text-zinc-300 dark:hover:border-amber-500/40 dark:hover:text-white"
    >
      {theme === "light" ? (
        <Moon size={17} weight="bold" />
      ) : (
        <Sun size={17} weight="bold" />
      )}
    </button>
  );
}
