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
    <div className="flex-1 px-3 pt-3 sm:px-6">
      <div className="mx-auto h-14 max-w-6xl animate-pulse rounded-2xl bg-[#EFE9DF] dark:bg-[#1E1B2C]" />
      <div className="mx-auto mt-4 max-w-6xl">
        <div className="h-[420px] animate-pulse rounded-3xl bg-[#241D46]/85" />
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
