"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  EyeSlash,
  LockKey,
  ShieldCheck,
  WarningCircle,
} from "@phosphor-icons/react";
import { PixelsBrandMark } from "./PixelsBrandMark";
import { ThemeToggle } from "./ThemeToggle";

export function AdminLoginGate({
  passwordConfigured,
}: {
  passwordConfigured: boolean;
}) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!password.trim() || submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!res.ok) {
        setError(payload.error || "Authentication failed.");
        setSubmitting(false);
        return;
      }

      router.refresh();
    } catch {
      setError("Network error while verifying password. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="h-16 border-b border-zinc-900/10 bg-stone-100/85 backdrop-blur-md dark:border-white/10 dark:bg-zinc-950/85">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <PixelsBrandMark />
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg border border-zinc-300 bg-white px-3.5 text-sm font-semibold text-zinc-900 transition-[transform,background-color] duration-150 ease-out hover:bg-zinc-50 active:scale-[0.97] dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              <ArrowLeft size={15} weight="bold" />
              <span>Leaderboard</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="studio-grid-bg flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-xl border border-zinc-900/15 bg-white p-7 shadow-sm dark:border-white/10 dark:bg-zinc-900/90 sm:p-8">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <LockKey size={22} weight="bold" />
          </div>

          <h1 className="mt-4 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Admin Portal Access
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Enter the Pixels Club admin password to add Rangers, update points,
            and manage monthly standings.
          </p>

          {!passwordConfigured ? (
            <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
              <WarningCircle
                size={18}
                weight="fill"
                className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
              />
              <div>
                <p className="font-semibold">Admin password not configured</p>
                <p className="mt-0.5">
                  Set <code className="font-mono">ADMIN_PASSWORD</code> in your
                  Vercel Project Environment Variables (or{" "}
                  <code className="font-mono">.env.local</code>) and redeploy.
                </p>
              </div>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="admin-password"
                className="block text-sm font-semibold text-zinc-900 dark:text-zinc-100"
              >
                Admin Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="h-11 w-full rounded-lg border border-zinc-300 bg-white pl-3.5 pr-11 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                >
                  {showPassword ? <EyeSlash size={17} /> : <Eye size={17} />}
                </button>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Protected by signed HttpOnly session cookie verification.
              </p>
            </div>

            {error ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300"
              >
                <WarningCircle size={16} weight="fill" className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting || !passwordConfigured}
              className="inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-amber-500 px-5 text-sm font-semibold text-zinc-950 transition-[transform,background-color,opacity] duration-150 ease-out hover:bg-amber-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShieldCheck size={18} weight="bold" />
              <span>{submitting ? "Verifying..." : "Unlock Admin Portal"}</span>
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
