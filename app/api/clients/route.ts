import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const CreateClientSchema = z.object({
  name: z.string().min(1).max(100),
  company: z.string().max(100).optional(),
  notes: z.string().max(2000).optional()
});

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("clients")
      .select("id, name, company, notes, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) return NextResponse.json({ error: "Failed to fetch clients" }, { status: 500 });
    return NextResponse.json({ clients: data ?? [] });
  } catch (err) {
    console.error("[clients GET] Error:", err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = CreateClientSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("clients")
      .insert({ ...parsed.data, user_id: user.id })
      .select("id, name, company")
      .single();

    if (error) return NextResponse.json({ error: "Failed to create client" }, { status: 500 });
    return NextResponse.json({ client: data }, { status: 201 });
  } catch (err) {
    console.error("[clients POST] Error:", err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
