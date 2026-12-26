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
  return "light";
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
      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] text-[#4A453E] transition-[transform,border-color,color] duration-150 ease-out hover:border-[#D5CCBE] hover:text-[#1F1D1A] active:scale-[0.97] dark:border-white/10 dark:bg-[#262238] dark:text-[#D4CEC4] dark:hover:text-white"
    >
      {theme === "dark" ? (
        <Sun size={16} weight="bold" />
      ) : (
        <Moon size={16} weight="bold" />
      )}
    </button>
  );
}
