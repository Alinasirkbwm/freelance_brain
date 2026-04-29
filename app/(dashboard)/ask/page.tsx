import { AskBar } from "@/components/AskBar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MessageSquare } from "lucide-react";

export default function AskPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Ask anything</h1>
        <p className="text-muted-foreground text-sm mt-1">Search across all your clients and notes</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-blue-600" />
            <CardTitle className="text-base">Your AI assistant</CardTitle>
          </div>
          <CardDescription>
            Ask questions like "What font did Nike want?", "What are my open decisions with Sarah?", or "Summarize everything about Acme Corp."
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AskBar placeholder="Ask anything across all your clients..." />
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { q: "What did I agree with my last client?", hint: "Decisions" },
          { q: "Who has an upcoming deadline this week?", hint: "Deadlines" },
          { q: "What are the brand preferences for each client?", hint: "Preferences" }
        ].map(({ q, hint }) => (
          <div key={hint} className="rounded-lg border p-3 text-sm">
            <p className="text-muted-foreground text-xs mb-1 font-medium uppercase tracking-wide">{hint}</p>
            <p className="text-foreground italic">"{q}"</p>
          </div>
        ))}
      </div>
    </div>
  );
}
