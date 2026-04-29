import { createClient } from "@/lib/supabase/server";
import { BrainDumpWrapper } from "@/components/BrainDumpWrapper";
import { AskBar } from "@/components/AskBar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Brain, Users, FileText } from "lucide-react";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [{ data: clients }, { count: entryCount }] = await Promise.all([
    supabase.from("clients").select("id,name,company,created_at").eq("user_id", user!.id).order("created_at", { ascending: false }),
    supabase.from("brain_entries").select("*", { count: "exact", head: true }).eq("user_id", user!.id)
  ]);

  const stats = [
    { label: "Clients", value: clients?.length ?? 0, icon: Users },
    { label: "Brain entries", value: entryCount ?? 0, icon: Brain },
    { label: "This week", value: "Active", icon: FileText }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Your AI-powered freelancer memory</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Icon className="h-4 w-4" />
                <span className="text-xs">{label}</span>
              </div>
              <p className="text-2xl font-semibold">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Ask bar */}
      <Card>
        <CardHeader><CardTitle className="text-base">Ask your brain</CardTitle></CardHeader>
        <CardContent><AskBar /></CardContent>
      </Card>

      {/* Brain dump */}
      <Card>
        <CardContent className="pt-6">
          <BrainDumpWrapper initialClients={clients ?? []} />
        </CardContent>
      </Card>

      {/* Recent entries hint */}
      {(entryCount ?? 0) === 0 && (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <Brain className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="font-medium">Your brain is empty</p>
          <p className="text-sm text-muted-foreground mt-1">Dump your first note above and watch the AI remember everything for you.</p>
        </div>
      )}
    </div>
  );
}
