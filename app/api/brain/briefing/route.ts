import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateBriefing, BrainEntry } from "@/lib/anthropic";

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const clientId = searchParams.get("clientId");

    if (!clientId) {
      return NextResponse.json({ error: "clientId is required" }, { status: 400 });
    }

    // Verify client belongs to this user
    const { data: client, error: clientError } = await supabase
      .from("clients")
      .select("id, name")
      .eq("id", clientId)
      .eq("user_id", user.id)
      .single();

    if (clientError || !client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    // Fetch all brain entries for this client
    const { data: entries, error: entriesError } = await supabase
      .from("brain_entries")
      .select("id, client_id, raw_text, summary, tags, created_at")
      .eq("client_id", clientId)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (entriesError) {
      return NextResponse.json({ error: "Failed to fetch entries" }, { status: 500 });
    }

    const briefing = await generateBriefing(client.name, (entries ?? []) as BrainEntry[]);

    return NextResponse.json({ briefing, clientName: client.name });
  } catch (err) {
    console.error("[briefing] Error:", err);
    return NextResponse.json({ error: "Failed to generate briefing" }, { status: 500 });
  }
}
