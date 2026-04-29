import { createClient } from "@/lib/supabase/server";
import { ClientCard } from "@/components/ClientCard";
import { Users } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function ClientsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: clients } = await supabase
    .from("clients")
    .select("id, name, company, created_at")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Clients</h1>
          <p className="text-muted-foreground text-sm mt-1">{clients?.length ?? 0} client{(clients?.length ?? 0) !== 1 ? "s" : ""}</p>
        </div>
        <Link href="/dashboard">
          <Button className="bg-blue-600 hover:bg-blue-700">+ Add via brain dump</Button>
        </Link>
      </div>

      {clients && clients.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {clients.map(client => <ClientCard key={client.id} client={client} />)}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-12 text-center">
          <Users className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="font-medium">No clients yet</p>
          <p className="text-sm text-muted-foreground mt-1 mb-4">Add your first brain dump on the dashboard and create a client there.</p>
          <Link href="/dashboard"><Button className="bg-blue-600 hover:bg-blue-700">Go to dashboard</Button></Link>
        </div>
      )}
    </div>
  );
}
