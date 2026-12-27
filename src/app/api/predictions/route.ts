import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { castPredictionVote } from "@/lib/storage";

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!id || id.length > 64) {
    return NextResponse.json(
      { error: "Valid entry id is required." },
      { status: 400 }
    );
  }

  try {
    const result = await castPredictionVote(id);
    if (!result) {
      return NextResponse.json({ error: "Entry not found." }, { status: 404 });
    }
    if (result.persisted) {
      revalidatePath("/");
    }
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Could not record prediction vote." },
      { status: 500 }
    );
  }
}
