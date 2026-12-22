import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  PersistenceNotConfiguredError,
  updateLeaderboardConfig,
} from "@/lib/storage";

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const cycleTitle =
    typeof body.cycleTitle === "string"
      ? body.cycleTitle.trim().slice(0, 60)
      : undefined;
  const subtitle =
    typeof body.subtitle === "string"
      ? body.subtitle.trim().slice(0, 220)
      : undefined;
  const buiraSubtitle =
    typeof body.buiraSubtitle === "string"
      ? body.buiraSubtitle.trim().slice(0, 220)
      : undefined;
  const resetAllPoints = body.resetAllPoints === true;

  try {
    const snapshot = await updateLeaderboardConfig({
      cycleTitle,
      subtitle,
      buiraSubtitle,
      resetAllPoints,
    });
    revalidatePath("/");
    revalidatePath("/admin");
    return NextResponse.json({ snapshot });
  } catch (err) {
    if (err instanceof PersistenceNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Failed to update cycle configuration." },
      { status: 500 }
    );
  }
}
