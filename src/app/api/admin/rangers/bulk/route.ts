import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  PersistenceNotConfiguredError,
  bulkAdjustRangers,
} from "@/lib/storage";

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

  const rawIds = Array.isArray(body.ids) ? body.ids : [];
  const ids = rawIds
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim());

  if (ids.length === 0) {
    return NextResponse.json(
      { error: "Select at least one Ranger for the bulk drop." },
      { status: 400 }
    );
  }

  const delta = Number(body.delta);
  if (!Number.isFinite(delta) || delta === 0) {
    return NextResponse.json(
      { error: "Point delta must be a non-zero number." },
      { status: 400 }
    );
  }

  const reason =
    typeof body.reason === "string" ? body.reason.trim().slice(0, 140) : undefined;

  try {
    const result = await bulkAdjustRangers({ ids, delta, reason });
    revalidatePath("/");
    revalidatePath("/admin");
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof PersistenceNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Failed to apply bulk point drop." },
      { status: 500 }
    );
  }
}
