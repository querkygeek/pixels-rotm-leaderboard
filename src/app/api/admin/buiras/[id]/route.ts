import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  PersistenceNotConfiguredError,
  adjustBuiraPoints,
  deleteBuira,
  updateBuiraDetails,
} from "@/lib/storage";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  try {
    if (body.action === "adjust") {
      const delta = Number(body.delta);
      if (!Number.isFinite(delta) || delta === 0) {
        return NextResponse.json(
          { error: "Point adjustment delta must be a non-zero number." },
          { status: 400 }
        );
      }
      const reason =
        typeof body.reason === "string"
          ? body.reason.trim().slice(0, 160)
          : undefined;
      const result = await adjustBuiraPoints({ id, delta, reason });
      if (!result) {
        return NextResponse.json(
          { error: "Buira entry not found." },
          { status: 404 }
        );
      }
      revalidatePath("/");
      revalidatePath("/admin");
      return NextResponse.json(result);
    }

    const name =
      typeof body.name === "string" ? body.name.trim().slice(0, 80) : undefined;
    if (name !== undefined && name.length < 2) {
      return NextResponse.json(
        { error: "Buira name must be at least 2 characters." },
        { status: 400 }
      );
    }

    const wing =
      typeof body.wing === "string" ? body.wing.trim().slice(0, 40) : undefined;
    const batch =
      typeof body.batch === "string"
        ? body.batch.trim().slice(0, 24)
        : undefined;
    const note =
      typeof body.note === "string" ? body.note.trim().slice(0, 160) : undefined;
    const points =
      body.points !== undefined && Number.isFinite(Number(body.points))
        ? Math.max(0, Number(body.points))
        : undefined;

    const result = await updateBuiraDetails({
      id,
      name,
      wing,
      batch,
      points,
      note,
    });
    if (!result) {
      return NextResponse.json(
        { error: "Buira entry not found." },
        { status: 404 }
      );
    }
    revalidatePath("/");
    revalidatePath("/admin");
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof PersistenceNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Failed to update Buira entry." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const snapshot = await deleteBuira(id);
    if (!snapshot) {
      return NextResponse.json(
        { error: "Buira entry not found." },
        { status: 404 }
      );
    }
    revalidatePath("/");
    revalidatePath("/admin");
    return NextResponse.json({ snapshot });
  } catch (err) {
    if (err instanceof PersistenceNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Failed to delete Buira entry." },
      { status: 500 }
    );
  }
}
