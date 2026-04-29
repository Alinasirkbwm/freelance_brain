import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PortalButton } from "@/components/PortalButton";
import { DeleteAccountButton } from "@/components/DeleteAccountButton";
import { User, CreditCard, AlertTriangle } from "lucide-react";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: userData } = await supabase
    .from("users")
    .select("plan, stripe_customer_id, created_at")
    .eq("id", user.id)
    .single();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">Manage your account and billing</p>
      </div>

      {/* Profile */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2"><User className="h-4 w-4" /><CardTitle className="text-base">Profile</CardTitle></div>
        </CardHeader>
        <CardContent className="space-y-2">
          <div>
            <p className="text-xs text-muted-foreground">Email</p>
            <p className="text-sm font-medium">{user.email}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Member since</p>
            <p className="text-sm font-medium">{new Date(userData?.created_at ?? user.created_at).toLocaleDateString()}</p>
          </div>
        </CardContent>
      </Card>

      {/* Billing */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2"><CreditCard className="h-4 w-4" /><CardTitle className="text-base">Billing</CardTitle></div>
          <CardDescription>Manage your subscription</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Current plan</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {userData?.plan === "pro" ? "$19/month · 7-day free trial included" : "Free — limited access"}
              </p>
            </div>
            <Badge variant={userData?.plan === "pro" ? "default" : "secondary"} className={userData?.plan === "pro" ? "bg-blue-600" : ""}>
              {userData?.plan === "pro" ? "Pro" : "Free"}
            </Badge>
          </div>
          {userData?.stripe_customer_id ? (
            <PortalButton />
          ) : (
            <a href="/upgrade" className="inline-flex h-9 items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-blue-700 transition-colors">
              Upgrade to Pro
            </a>
          )}
        </CardContent>
      </Card>

      {/* Danger zone */}
      <Card className="border-destructive/30">
        <CardHeader>
          <div className="flex items-center gap-2 text-destructive"><AlertTriangle className="h-4 w-4" /><CardTitle className="text-base">Danger zone</CardTitle></div>
          <CardDescription>These actions are permanent and cannot be undone.</CardDescription>
        </CardHeader>
        <CardContent>
          <DeleteAccountButton />
        </CardContent>
      </Card>
    </div>
  );
}
