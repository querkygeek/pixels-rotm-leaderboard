import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  PersistenceNotConfiguredError,
  addRanger,
  getLeaderboardSnapshot,
} from "@/lib/storage";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const snapshot = await getLeaderboardSnapshot();
  return NextResponse.json(snapshot, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 2 || name.length > 80) {
    return NextResponse.json(
      { error: "Ranger name must be between 2 and 80 characters." },
      { status: 400 }
    );
  }

  const wing =
    typeof body.wing === "string" && body.wing.trim()
      ? body.wing.trim().slice(0, 40)
      : "Photography";
  const batch =
    typeof body.batch === "string" ? body.batch.trim().slice(0, 24) : "";
  const avatarUrl =
    typeof body.avatarUrl === "string" ? body.avatarUrl.trim() : undefined;
  const reason =
    typeof body.reason === "string" ? body.reason.trim().slice(0, 140) : undefined;
  const rawPoints = Number(body.points ?? 0);
  const points = Number.isFinite(rawPoints) ? Math.max(0, rawPoints) : 0;

  try {
    const result = await addRanger({
      name,
      wing,
      batch,
      points,
      avatarUrl,
      reason,
    });
    revalidatePath("/");
    revalidatePath("/admin");
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof PersistenceNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Failed to add Ranger." },
      { status: 500 }
    );
  }
}
