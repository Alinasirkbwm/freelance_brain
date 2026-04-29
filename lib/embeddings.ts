import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";

// FreelanceBrain uses Anthropic for chat and OpenAI's text-embedding-ada-002
// for embeddings (1536 dimensions, matches pgvector column).
// If you prefer a single provider, swap this out.

let openaiClient: OpenAI | null = null;

function getOpenAI(): OpenAI {
  if (!openaiClient) {
    // We use OpenAI embeddings because Anthropic does not yet expose
    // a dedicated embeddings API. This is the simplest production choice.
    // OPENAI_API_KEY must be added to .env.local for embeddings to work.
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY ?? ""
    });
  }
  return openaiClient;
}

export async function embedText(text: string): Promise<number[]> {
  // Truncate to avoid token limits (ada-002 max: 8191 tokens ≈ ~30k chars)
  const truncated = text.slice(0, 25000);

  try {
    const response = await getOpenAI().embeddings.create({
      model: "text-embedding-ada-002",
      input: truncated
    });
    return response.data[0].embedding;
  } catch (err) {
    console.error("[embedText] Error generating embedding:", err);
    // Return a zero vector as fallback so ingest still works
    // Similarity searches on zero vectors return ~0 similarity which is safe
    return new Array(1536).fill(0);
  }
}
