import { Suspense } from "react";
import { connection } from "next/server";
import { LeaderboardClient } from "@/components/LeaderboardClient";
import { PublicHeader } from "@/components/PublicHeader";
import { getLeaderboardSnapshot } from "@/lib/storage";

async function LiveLeaderboardContent() {
  await connection();
  const snapshot = await getLeaderboardSnapshot();
  return (
    <>
      <PublicHeader cycleTitle={snapshot.config.cycleTitle} />
      <LeaderboardClient initialData={snapshot} />
    </>
  );
}

function LeaderboardSkeleton() {
  return (
    <div className="flex-1">
      <div className="h-16 border-b border-zinc-900/10 bg-stone-100/85 dark:border-white/10 dark:bg-zinc-950/85" />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="h-4 w-56 animate-pulse rounded bg-zinc-300 dark:bg-zinc-800" />
            <div className="h-12 w-80 animate-pulse rounded bg-zinc-300 dark:bg-zinc-800" />
            <div className="h-16 w-full max-w-lg animate-pulse rounded bg-zinc-200 dark:bg-zinc-900" />
          </div>
          <div className="h-56 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-900 lg:col-span-5" />
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="flex min-h-[100dvh] flex-col">
      <Suspense fallback={<LeaderboardSkeleton />}>
        <LiveLeaderboardContent />
      </Suspense>
    </main>
  );
}
