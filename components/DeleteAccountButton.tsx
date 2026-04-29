"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export function DeleteAccountButton() {
  const [confirm, setConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  }

  if (!confirm) {
    return (
      <Button variant="outline" className="text-destructive border-destructive/40 hover:bg-destructive/5" onClick={() => setConfirm(true)}>
        Delete account
      </Button>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Are you sure? This will permanently delete all your clients and brain entries.</p>
      <div className="flex gap-2">
        <Button variant="destructive" disabled={loading} onClick={handleDelete}>
          {loading ? "Deleting..." : "Yes, delete everything"}
        </Button>
        <Button variant="outline" onClick={() => setConfirm(false)}>Cancel</Button>
      </div>
    </div>
  );
}
