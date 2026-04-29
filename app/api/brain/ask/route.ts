import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { answerFromContext, BrainEntry } from "@/lib/anthropic";
import { embedText } from "@/lib/embeddings";
import { checkRateLimit } from "@/lib/ratelimit";

const AskSchema = z.object({
  query: z.string().min(1).max(500),
  clientId: z.string().uuid().optional().nullable()
});

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Rate limit: 10 requests/min
    const { allowed, remaining } = checkRateLimit(user.id);
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a moment." },
        { status: 429, headers: { "X-RateLimit-Remaining": "0" } }
      );
    }

    const body = await req.json();
    const parsed = AskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { query, clientId } = parsed.data;

    // 1. Embed the query
    const queryEmbedding = await embedText(query);

    // 2. Vector similarity search
    const { data: chunks, error: searchError } = await supabase.rpc(
      "match_brain_entries",
      {
        query_embedding: JSON.stringify(queryEmbedding),
        match_user_id: user.id,
        match_client_id: clientId ?? null,
        match_count: 5
      }
    );

    if (searchError) {
      console.error("[ask] Search error:", searchError);
      return NextResponse.json({ error: "Search failed" }, { status: 500 });
    }

    const entries = (chunks ?? []) as BrainEntry[];

    if (entries.length === 0) {
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue("I don't have any notes to answer that question yet. Add some brain dumps first!");
          controller.close();
        }
      });
      return new Response(stream, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "X-Sources": JSON.stringify([]),
          "X-RateLimit-Remaining": String(remaining)
        }
      });
    }

    // 3. Stream Claude answer
    const aiStream = answerFromContext(query, entries);
    const encoder = new TextEncoder();

    const transformedStream = new ReadableStream({
      async start(controller) {
        const reader = aiStream.getReader();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            controller.enqueue(encoder.encode(value));
          }
        } finally {
          controller.close();
        }
      }
    });

    const sources = entries.map(e => ({
      id: e.id,
      summary: e.summary ?? e.raw_text.slice(0, 100),
      created_at: e.created_at,
      similarity: e.similarity
    }));

    return new Response(transformedStream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Sources": JSON.stringify(sources),
        "X-RateLimit-Remaining": String(remaining)
      }
    });
  } catch (err) {
    console.error("[ask] Unexpected error:", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
