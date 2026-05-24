import { NextResponse } from "next/server";
import { analyzeWithGroq } from "@/lib/groq";
import { getSupabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const inputText = String(body.inputText || "").trim();
    const sourceLabel = body.sourceLabel ? String(body.sourceLabel).trim() : "";
    const authorization = request.headers.get("authorization");
    const accessToken = authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : null;

    if (inputText.length < 12) {
      return NextResponse.json(
        { error: "Paste a longer claim, article excerpt, headline, or forwarded message." },
        { status: 400 }
      );
    }

    if (inputText.length > 8000) {
      return NextResponse.json(
        { error: "Please keep the text under 8,000 characters for this MVP." },
        { status: 400 }
      );
    }

    const result = await analyzeWithGroq(inputText, sourceLabel);
    const supabase = getSupabaseAdmin();
    let savedId: string | null = null;
    let userId: string | null = null;

    if (supabase) {
      if (accessToken) {
        const { data } = await supabase.auth.getUser(accessToken);
        userId = data.user?.id ?? null;
      }

      const { data, error } = await supabase
        .from("analyses")
        .insert({
          user_id: userId,
          input_text: inputText,
          source_label: sourceLabel || null,
          result
        })
        .select("id")
        .single();

      if (!error) {
        savedId = data.id;
      }
    }

    return NextResponse.json({
      result,
      savedId,
      userId,
      persisted: Boolean(savedId)
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";

    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
