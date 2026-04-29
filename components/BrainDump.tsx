"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { Loader2, Brain } from "lucide-react";

interface Client { id: string; name: string; company?: string }

interface BrainDumpProps {
  clients: Client[];
  onSuccess?: () => void;
  onClientCreated?: (client: Client) => void;
}

export function BrainDump({ clients, onSuccess, onClientCreated }: BrainDumpProps) {
  const [text, setText] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [newClientName, setNewClientName] = useState("");
  const [showNewClient, setShowNewClient] = useState(false);
  const [loading, setLoading] = useState(false);
  const [extractedTags, setExtractedTags] = useState<string[]>([]);
  const MAX = 10000;

  async function handleCreateClient() {
    if (!newClientName.trim()) return;
    const res = await fetch("/api/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newClientName.trim() })
    });
    if (res.ok) {
      const { client } = await res.json() as { client: Client };
      onClientCreated?.(client);
      setSelectedClientId(client.id);
      setShowNewClient(false);
      setNewClientName("");
    }
  }

  async function handleSubmit() {
    if (!text.trim()) return;
    setLoading(true);
    setExtractedTags([]);
    try {
      const res = await fetch("/api/brain/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawText: text,
          clientId: selectedClientId || null
        })
      });
      const data = await res.json() as { success?: boolean; tags?: string[]; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Failed");
      setExtractedTags(data.tags ?? []);
      setText("");
      toast({ title: "Saved to your brain", description: `Extracted ${data.tags?.length ?? 0} tags` });
      onSuccess?.();
    } catch (err) {
      toast({ variant: "destructive", title: "Failed to save", description: err instanceof Error ? err.message : "Please try again" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-1">
        <Brain className="h-5 w-5 text-blue-600" />
        <Label className="text-base font-semibold">Brain dump</Label>
      </div>

      <div className="space-y-2">
        <Label htmlFor="client-select">Client</Label>
        <div className="flex gap-2">
          <select
            id="client-select"
            value={selectedClientId}
            onChange={(e) => setSelectedClientId(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="">No specific client</option>
            {clients.map(c => (
              <option key={c.id} value={c.id}>{c.name}{c.company ? ` (${c.company})` : ""}</option>
            ))}
          </select>
          <Button variant="outline" size="sm" onClick={() => setShowNewClient(!showNewClient)}>
            + New
          </Button>
        </div>

        {showNewClient && (
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Client name..."
              value={newClientName}
              onChange={(e) => setNewClientName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreateClient()}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
            <Button size="sm" onClick={handleCreateClient} disabled={!newClientName.trim()}>Save</Button>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex justify-between">
          <Label htmlFor="brain-text">Your notes</Label>
          <span className="text-xs text-muted-foreground">{text.length}/{MAX}</span>
        </div>
        <Textarea
          id="brain-text"
          placeholder="Paste an email, type a decision, summarize a call... anything about this client."
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX))}
          className="min-h-[160px] resize-none"
        />
      </div>

      <Button onClick={handleSubmit} disabled={!text.trim() || loading} className="w-full bg-blue-600 hover:bg-blue-700">
        {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Processing...</> : "Save to brain"}
      </Button>

      {extractedTags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {extractedTags.map(tag => (
            <Badge key={tag} variant="secondary">{tag}</Badge>
          ))}
        </div>
      )}
    </div>
  );
}
