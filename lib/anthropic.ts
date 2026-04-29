import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

export interface SummaryResult {
  summary: string;
  tags: string[];
}

export interface BrainEntry {
  id: string;
  client_id: string | null;
  raw_text: string;
  summary: string | null;
  tags: string[];
  created_at: string;
  similarity?: number;
}

export async function summarizeAndTag(rawText: string): Promise<SummaryResult> {
  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 512,
    messages: [
      {
        role: "user",
        content: `You are a note-processing assistant. Given the following raw note, extract:
1. A concise summary (2-3 sentences max)
2. 3-6 relevant tags (single words or short phrases)

Respond ONLY with valid JSON in this exact format:
{"summary": "...", "tags": ["tag1", "tag2", "tag3"]}

Raw note:
${rawText}`
      }
    ]
  });

  const text = message.content[0].type === "text" ? message.content[0].text : "";
  const cleaned = text.replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(cleaned) as SummaryResult;
  return parsed;
}

export function answerFromContext(
  query: string,
  chunks: BrainEntry[]
): ReadableStream<string> {
  const context = chunks
    .map((c, i) => `[${i + 1}] ${c.summary ?? c.raw_text}`)
    .join("\n\n");

  const stream = new ReadableStream<string>({
    async start(controller) {
      try {
        const response = await client.messages.create({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1024,
          stream: true,
          system:
            "You are the user's personal assistant who has read all their client notes. Answer based only on the provided context. Be direct and specific. If the context does not contain the answer, say so honestly.",
          messages: [
            {
              role: "user",
              content: `Context from your notes:\n\n${context}\n\nQuestion: ${query}`
            }
          ]
        });

        for await (const event of response) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            controller.enqueue(event.delta.text);
          }
        }
        controller.close();
      } catch (err) {
        controller.error(err);
      }
    }
  });

  return stream;
}

export async function generateBriefing(
  clientName: string,
  entries: BrainEntry[]
): Promise<string> {
  if (entries.length === 0) {
    return `No notes found for ${clientName} yet. Add your first brain dump to get a briefing.`;
  }

  const context = entries
    .map((e) => `- ${e.summary ?? e.raw_text} (${new Date(e.created_at).toLocaleDateString()})`)
    .join("\n");

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `You are preparing a pre-call briefing card for a freelancer about to speak with their client "${clientName}".

Based on these notes:
${context}

Generate a structured briefing with these sections:
## Current projects
## Key preferences
## Open decisions
## Upcoming deadlines
## Things to remember

Be concise, bullet-pointed, and actionable. Only include sections that have relevant information.`
      }
    ]
  });

  return message.content[0].type === "text" ? message.content[0].text : "";
}

export async function generateDigestEmail(
  userName: string,
  entries: BrainEntry[]
): Promise<string> {
  if (entries.length === 0) {
    return `Hi ${userName},\n\nNo activity recorded this week. Log into FreelanceBrain and add your first note!\n\nFreelanceBrain`;
  }

  const context = entries
    .map((e) => `- ${e.summary ?? e.raw_text}`)
    .join("\n");

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 768,
    messages: [
      {
        role: "user",
        content: `Write a friendly weekly digest email for a freelancer named ${userName}.

Their notes from the past 7 days:
${context}

Write a warm, professional email that:
- Opens with a brief greeting
- Summarizes the key themes across their client work this week
- Highlights anything that might need attention
- Closes with an encouraging sign-off

Plain text only. Keep it under 300 words.`
      }
    ]
  });

  return message.content[0].type === "text" ? message.content[0].text : "";
}
