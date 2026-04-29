import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { generateDigestEmail } from "@/lib/anthropic";
import { sendDigestEmail } from "@/lib/resend";

export async function GET(req: NextRequest) {
  // Verify cron secret
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createServiceClient();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  // Get all pro users
  const { data: users, error: usersError } = await supabase
    .from("users")
    .select("id, email")
    .eq("plan", "pro");

  if (usersError || !users) {
    console.error("[digest] Failed to fetch users:", usersError);
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 });
  }

  const results = { sent: 0, failed: 0, skipped: 0 };

  for (const user of users) {
    try {
      const { data: entries } = await supabase
        .from("brain_entries")
        .select("id, client_id, raw_text, summary, tags, created_at")
        .eq("user_id", user.id)
        .gte("created_at", sevenDaysAgo)
        .order("created_at", { ascending: false });

      if (!entries || entries.length === 0) {
        results.skipped++;
        continue;
      }

      const userName = user.email.split("@")[0];
      const emailContent = await generateDigestEmail(userName, entries as any);

      await sendDigestEmail(
        user.email,
        `Your weekly FreelanceBrain digest — ${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric" })}`,
        emailContent
      );

      // Log digest sent
      await supabase.from("digests").insert({
        user_id: user.id,
        content: emailContent
      });

      results.sent++;
    } catch (err) {
      console.error(`[digest] Failed for user ${user.id}:`, err);
      results.failed++;
    }
  }

  return NextResponse.json({ success: true, ...results });
}
