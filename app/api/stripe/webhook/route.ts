import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { createServiceClient } from "@/lib/supabase/server";
import Stripe from "stripe";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");

  if (!sig) {
    return NextResponse.json({ error: "No signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("[webhook] Signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  // Process async — always return 200 to Stripe immediately
  processWebhookEvent(event).catch(console.error);

  return NextResponse.json({ received: true });
}

async function processWebhookEvent(event: Stripe.Event): Promise<void> {
  const supabase = await createServiceClient();

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId ?? session.client_reference_id;
      if (!userId) break;

      await supabase
        .from("users")
        .update({
          plan: "pro",
          stripe_customer_id: session.customer as string,
          stripe_sub_id: session.subscription as string
        })
        .eq("id", userId);
      break;
    }

    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      await supabase
        .from("users")
        .update({ plan: "free", stripe_sub_id: null })
        .eq("stripe_sub_id", sub.id);
      break;
    }

    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;
      const plan = sub.status === "active" || sub.status === "trialing" ? "pro" : "free";
      await supabase
        .from("users")
        .update({ plan })
        .eq("stripe_sub_id", sub.id);
      break;
    }

    default:
      break;
  }
}
