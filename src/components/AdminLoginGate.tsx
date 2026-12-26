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
      <header className="px-3 pt-3 sm:px-6">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between rounded-2xl border border-[#EAE3D8] bg-white/90 px-4 shadow-[0_4px_20px_rgba(31,29,26,0.06)] backdrop-blur-md dark:border-white/10 dark:bg-[#1C192A]/90 sm:px-5">
          <PixelsBrandMark />
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] px-3.5 text-sm font-semibold text-[#1F1D1A] transition-[transform,background-color] duration-150 ease-out hover:bg-white active:scale-[0.97] dark:border-white/15 dark:bg-[#262238] dark:text-[#F8F5EF]"
            >
              <ArrowLeft size={15} weight="bold" />
              <span>Leaderboard</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="passion-card-shadow w-full max-w-md rounded-3xl border border-[#EAE3D8] bg-white p-7 dark:border-white/10 dark:bg-[#1E1B2C] sm:p-8">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFEBE4] text-[#C94426] dark:bg-[#E55B3C]/20 dark:text-[#F7967D]">
            <LockKey size={22} weight="bold" />
          </div>

          <h1 className="mt-4 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#1F1D1A] dark:text-[#F8F5EF]">
            Admin Portal Access
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#615A52] dark:text-[#B8B0C4]">
            Enter the Pixels Club admin password to manage Rangers, Buira of
            the Month entries, and live points.
          </p>

          {!passwordConfigured ? (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#F4C4AD] bg-[#FFF4EE] p-3.5 text-xs leading-relaxed text-[#8C2D18] dark:border-[#E55B3C]/40 dark:bg-[#E55B3C]/15 dark:text-[#F7B6A5]">
              <WarningCircle
                size={18}
                weight="fill"
                className="mt-0.5 shrink-0 text-[#E55B3C]"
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
                className="block text-sm font-semibold text-[#1F1D1A] dark:text-[#F8F5EF]"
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
                  className="h-11 w-full rounded-xl border border-[#E4DDD2] bg-[#FAF7F2] pl-3.5 pr-11 text-sm text-[#1F1D1A] placeholder:text-[#7C756B] focus:border-[#E55B3C] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#151221] dark:text-[#F8F5EF] dark:placeholder:text-[#9890A6]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#7C756B] hover:text-[#1F1D1A] dark:text-[#9890A6] dark:hover:text-white"
                >
                  {showPassword ? <EyeSlash size={17} /> : <Eye size={17} />}
                </button>
              </div>
              <p className="text-xs text-[#7C756B] dark:text-[#9890A6]">
                Protected by signed HttpOnly session cookie verification.
              </p>
            </div>

            {error ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300"
              >
                <WarningCircle size={16} weight="fill" className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting || !passwordConfigured}
              className="inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-t from-[#26231F] to-[#3B3732] px-5 text-sm font-semibold text-[#FAF7F2] shadow-sm transition-[transform,opacity] duration-150 ease-out hover:opacity-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:from-[#E55B3C] dark:to-[#F07356] dark:text-white"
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
