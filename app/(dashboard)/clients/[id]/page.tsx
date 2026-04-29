import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { BriefingCard } from "@/components/BriefingCard";
import { AskBar } from "@/components/AskBar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, Calendar } from "lucide-react";

interface PageProps { params: { id: string } }

export default async function ClientPage({ params }: PageProps) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: client } = await supabase
    .from("clients")
    .select("id, name, company, notes, created_at")
    .eq("id", params.id)
    .eq("user_id", user!.id)
    .single();

  if (!client) notFound();

  const { data: entries } = await supabase
    .from("brain_entries")
    .select("id, summary, tags, created_at")
    .eq("client_id", params.id)
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false })
    .limit(20);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold text-lg flex-shrink-0">
          {client.name[0].toUpperCase()}
        </div>
        <div>
          <h1 className="text-2xl font-semibold">{client.name}</h1>
          {client.company && (
            <div className="flex items-center gap-1 text-sm text-muted-foreground mt-0.5">
              <Building2 className="h-3.5 w-3.5" />
              {client.company}
            </div>
          )}
          <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
            <Calendar className="h-3 w-3" />
            Client since {new Date(client.created_at).toLocaleDateString()}
          </div>
        </div>
      </div>

      {/* Ask bar scoped to this client */}
      <Card>
        <CardHeader><CardTitle className="text-base">Ask about {client.name}</CardTitle></CardHeader>
        <CardContent>
          <AskBar clientId={client.id} placeholder={`Ask anything about ${client.name}...`} />
        </CardContent>
      </Card>

      {/* Briefing card */}
      <Card>
        <CardHeader><CardTitle className="text-base">Pre-call briefing</CardTitle></CardHeader>
        <CardContent>
          <BriefingCard clientId={client.id} clientName={client.name} />
        </CardContent>
      </Card>

      {/* Brain entries */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Brain entries ({entries?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {entries && entries.length > 0 ? (
            <div className="space-y-3">
              {entries.map(entry => (
                <div key={entry.id} className="rounded-lg border p-3 space-y-2">
                  <p className="text-sm">{entry.summary}</p>
                  <div className="flex flex-wrap gap-1.5 items-center">
                    {(entry.tags as string[]).map((tag: string) => (
                      <Badge key={tag} variant="secondary" className="text-[11px]">{tag}</Badge>
                    ))}
                    <span className="text-xs text-muted-foreground ml-auto">
                      {new Date(entry.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No entries yet. Go to the dashboard and dump some notes about {client.name}.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
