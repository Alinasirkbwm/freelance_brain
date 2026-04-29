"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Brain, Check, Loader2 } from "lucide-react";

export default function UpgradePage() {
  const [loading, setLoading] = useState(false);
  async function handleCheckout() {
    setLoading(true);
    const res = await fetch("/api/stripe/checkout", { method: "POST" });
    const { url, error } = await res.json() as { url?: string; error?: string };
    if (url) window.location.href = url;
    else { alert(error ?? "Something went wrong"); setLoading(false); }
  }
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
      <Card className="w-full max-w-sm shadow-lg">
        <CardHeader className="text-center pb-2">
          <div className="flex justify-center mb-3"><div className="h-14 w-14 rounded-full bg-blue-100 flex items-center justify-center"><Brain className="h-7 w-7 text-blue-600" /></div></div>
          <CardTitle className="text-xl">FreelanceBrain Pro</CardTitle>
          <CardDescription><span className="text-3xl font-bold text-foreground">$19</span><span className="text-muted-foreground">/month</span></CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul className="space-y-2">
            {["Unlimited brain entries","AI answers across all clients","Pre-call briefing cards","Weekly email digest","7-day free trial"].map(f => (
              <li key={f} className="flex items-center gap-2 text-sm"><Check className="h-4 w-4 text-blue-600 flex-shrink-0" />{f}</li>
            ))}
          </ul>
          <Button className="w-full bg-blue-600 hover:bg-blue-700 h-11 text-base" onClick={handleCheckout} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Start free trial"}
          </Button>
          <p className="text-xs text-center text-muted-foreground">No credit card required for trial. Cancel anytime.</p>
        </CardContent>
      </Card>
    </div>
  );
}
