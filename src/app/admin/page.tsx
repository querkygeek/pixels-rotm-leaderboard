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
    <div className="flex min-h-[100dvh] flex-col px-3 pt-3 sm:px-6">
      <div className="mx-auto h-14 w-full max-w-6xl animate-pulse rounded-2xl bg-[#EFE9DF] dark:bg-[#1E1B2C]" />
      <div className="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4">
        <div className="h-80 w-full animate-pulse rounded-3xl bg-[#EFE9DF] dark:bg-[#1E1B2C]" />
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
