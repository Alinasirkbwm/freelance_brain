import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createPortalSession } from "@/lib/stripe";

export async function POST() {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { data: userData } = await supabase.from("users").select("stripe_customer_id").eq("id", user.id).single();
    if (!userData?.stripe_customer_id) return NextResponse.json({ error: "No billing account" }, { status: 400 });
    const url = await createPortalSession(userData.stripe_customer_id);
    return NextResponse.json({ url });
  } catch {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
