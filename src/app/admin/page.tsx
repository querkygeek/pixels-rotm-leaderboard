import { Suspense } from "react";
import { connection } from "next/server";
import { AdminDashboard } from "@/components/AdminDashboard";
import { AdminLoginGate } from "@/components/AdminLoginGate";
import {
  isAdminAuthenticated,
  isAdminPasswordConfigured,
} from "@/lib/auth";
import { getLeaderboardSnapshot } from "@/lib/storage";

async function AdminPortalGate() {
  await connection();
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return (
      <AdminLoginGate passwordConfigured={isAdminPasswordConfigured()} />
    );
  }

  const snapshot = await getLeaderboardSnapshot();
  return <AdminDashboard initialData={snapshot} />;
}

function AdminSkeleton() {
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <div className="h-16 border-b border-zinc-900/10 bg-stone-100/85 dark:border-white/10 dark:bg-zinc-950/85" />
      <div className="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4">
        <div className="h-80 w-full animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-900" />
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminPortalGate />
    </Suspense>
  );
}
