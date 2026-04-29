import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { summarizeAndTag } from "@/lib/anthropic";
import { embedText } from "@/lib/embeddings";
import { sanitizeText } from "@/lib/sanitize";

const IngestSchema = z.object({
  clientId: z.string().uuid().optional().nullable(),
  rawText: z.string().min(1).max(10000)
});

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = IngestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { clientId, rawText } = parsed.data;
    const clean = sanitizeText(rawText);

    // 1. AI summarize + tag
    const { summary, tags } = await summarizeAndTag(clean);

    // 2. Generate embedding
    const embedding = await embedText(summary + " " + clean);

    // 3. Store in DB
    const { data, error: insertError } = await supabase
      .from("brain_entries")
      .insert({
        user_id: user.id,
        client_id: clientId ?? null,
        raw_text: clean,
        summary,
        embedding: JSON.stringify(embedding),
        tags
      })
      .select("id, summary, tags")
      .single();

    if (insertError) {
      console.error("[ingest] DB error:", insertError);
      return NextResponse.json({ error: "Failed to save entry" }, { status: 500 });
    }

    return NextResponse.json({ success: true, id: data.id, summary: data.summary, tags: data.tags });
  } catch (err) {
    console.error("[ingest] Unexpected error:", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
