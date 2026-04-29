"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Printer, FileText } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface BriefingCardProps {
  clientId: string;
  clientName: string;
}

export function BriefingCard({ clientId, clientName }: BriefingCardProps) {
  const [briefing, setBriefing] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState(false);

  async function handleGenerate() {
    setLoading(true);
    try {
      const res = await fetch(`/api/brain/briefing?clientId=${clientId}`);
      const data = await res.json() as { briefing?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Failed");
      setBriefing(data.briefing ?? "");
      setGenerated(true);
    } catch (err) {
      toast({ variant: "destructive", title: "Failed to generate briefing", description: err instanceof Error ? err.message : "Please try again" });
    } finally {
      setLoading(false);
    }
  }

  const sections = briefing.split(/^## /m).filter(Boolean).map(block => {
    const lines = block.split("\n");
    return { title: lines[0].trim(), content: lines.slice(1).join("\n").trim() };
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button onClick={handleGenerate} disabled={loading} variant="outline">
          {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Generating...</> : <><FileText className="mr-2 h-4 w-4" />Generate briefing</>}
        </Button>
        {generated && (
          <Button variant="ghost" size="sm" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" />Print
          </Button>
        )}
      </div>

      {generated && (
        <div className="print:shadow-none space-y-4" id="briefing-content">
          <div className="text-sm text-muted-foreground">
            Pre-call briefing for <span className="font-semibold text-foreground">{clientName}</span> · Generated {new Date().toLocaleDateString()}
          </div>

          {sections.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {sections.map((s) => (
                <Card key={s.title} className="print:break-inside-avoid">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold text-blue-600">{s.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">{s.content || "Nothing noted yet."}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{briefing}</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
