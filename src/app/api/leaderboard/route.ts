import { NextResponse, connection } from "next/server";
import { getLeaderboardSnapshot } from "@/lib/storage";

export async function GET() {
  await connection();
  const snapshot = await getLeaderboardSnapshot();
  return NextResponse.json(snapshot, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
