"use client";
import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, Search, ChevronDown, ChevronUp } from "lucide-react";

interface Source {
  id: string;
  summary: string;
  created_at: string;
  similarity: number;
}

interface AskBarProps {
  clientId?: string;
  placeholder?: string;
}

export function AskBar({ clientId, placeholder = "Ask anything about your clients..." }: AskBarProps) {
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSources, setShowSources] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  async function handleAsk() {
    if (!query.trim() || loading) return;
    setLoading(true);
    setAnswer("");
    setSources([]);
    setShowSources(false);

    abortRef.current?.abort();
    abortRef.current = new AbortController();

    try {
      const res = await fetch("/api/brain/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, clientId: clientId ?? null }),
        signal: abortRef.current.signal
      });

      if (!res.ok) {
        const err = await res.json() as { error: string };
        setAnswer(err.error ?? "Something went wrong.");
        return;
      }

      // Parse sources from header
      const sourcesHeader = res.headers.get("X-Sources");
      if (sourcesHeader) {
        try { setSources(JSON.parse(sourcesHeader) as Source[]); } catch {}
      }

      // Stream the response
      const reader = res.body?.getReader();
      if (!reader) return;
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        setAnswer(accumulated);
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setAnswer("Failed to get an answer. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={placeholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAsk()}
            className="pl-9"
          />
        </div>
        <Button onClick={handleAsk} disabled={!query.trim() || loading} className="bg-blue-600 hover:bg-blue-700">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Ask"}
        </Button>
      </div>

      {answer && (
        <div className="rounded-lg border bg-card p-4 space-y-3">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{answer}</p>

          {sources.length > 0 && (
            <div>
              <button
                onClick={() => setShowSources(!showSources)}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                {showSources ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                {sources.length} source{sources.length !== 1 ? "s" : ""} used
              </button>

              {showSources && (
                <div className="mt-2 space-y-2">
                  {sources.map(s => (
                    <div key={s.id} className="rounded-md bg-muted p-2">
                      <p className="text-xs text-muted-foreground">{s.summary}</p>
                      <div className="flex gap-2 mt-1">
                        <Badge variant="outline" className="text-[10px]">
                          {Math.round((s.similarity ?? 0) * 100)}% match
                        </Badge>
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(s.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
