import OpenAI from "openai";

let _client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!_client) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY environment variable is not set");
    }
    _client = new OpenAI({ apiKey });
  }
  return _client;
}

function isConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

/**
 * Build a readable story text from selected/canonical segments for LLM prompts.
 */
function formatStoryText(
  title: string,
  description: string,
  canonicalSegments: { content: string }[],
  genre?: string
): string {
  const parts: string[] = [];
  parts.push(`Title: ${title}`);
  if (genre) parts.push(`Genre: ${genre}`);
  if (description) parts.push(`Description: ${description}`);
  if (canonicalSegments.length > 0) {
    parts.push("\nStory so far:");
    canonicalSegments.forEach((seg, i) => {
      parts.push(`[Part ${i + 1}] ${seg.content}`);
    });
  }
  return parts.join("\n");
}

export interface SuggestionResult {
  suggestions: string[];
  error?: string;
}

/**
 * Generate 3 continuation suggestions for the story.
 */
export async function suggestContinuation(
  title: string,
  description: string,
  canonicalSegments: { content: string }[],
  genre?: string
): Promise<SuggestionResult> {
  if (!isConfigured()) {
    return {
      suggestions: [],
      error: "LLM not configured. Set the OPENAI_API_KEY environment variable.",
    };
  }

  const storyText = formatStoryText(
    title,
    description,
    canonicalSegments,
    genre
  );

  try {
    const client = getClient();
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a creative writing assistant for a collaborative story game. " +
            "Generate exactly 3 short, distinct story continuation suggestions (1-3 sentences each). " +
            "Each suggestion should take the story in a different direction. " +
            "Format your response as a JSON array of strings: [\"suggestion 1\", \"suggestion 2\", \"suggestion 3\"]. " +
            "Keep each suggestion under 150 words. Be creative, engaging, and appropriate for all audiences.",
        },
        {
          role: "user",
          content: `Here is the story so far:\n\n${storyText}\n\nGenerate 3 continuation suggestions.`,
        },
      ],
      max_tokens: 800,
      temperature: 0.9,
    });

    const text = response.choices[0]?.message?.content ?? "[]";
    // Extract JSON array from the response
    const match = text.match(/\[[\s\S]*\]/);
    if (!match) {
      return { suggestions: [], error: "Could not parse suggestions" };
    }
    const suggestions = JSON.parse(match[0]) as string[];
    return { suggestions: suggestions.slice(0, 3) };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return { suggestions: [], error: message };
  }
}

export interface SummaryResult {
  summary: string;
  error?: string;
}

/**
 * Generate a short summary/synopsis of the canonical story arc.
 */
export async function generateSummary(
  title: string,
  description: string,
  canonicalSegments: { content: string }[],
  genre?: string
): Promise<SummaryResult> {
  if (!isConfigured()) {
    return {
      summary: "",
      error: "LLM not configured. Set the OPENAI_API_KEY environment variable.",
    };
  }

  if (canonicalSegments.length === 0) {
    return { summary: "", error: "No canonical segments to summarize yet." };
  }

  const storyText = formatStoryText(
    title,
    description,
    canonicalSegments,
    genre
  );

  try {
    const client = getClient();
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a skilled editor. Write a brief, engaging synopsis (2-4 sentences) " +
            "of the collaborative story so far. Make it sound like a book blurb. " +
            "Do not add your own story elements — only summarize what is provided.",
        },
        {
          role: "user",
          content: `Summarize this collaborative story:\n\n${storyText}`,
        },
      ],
      max_tokens: 300,
      temperature: 0.7,
    });

    const summary = response.choices[0]?.message?.content?.trim() ?? "";
    return { summary };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return { summary: "", error: message };
  }
}

export interface ModerationResult {
  flagged: boolean;
  reason?: string;
}

/**
 * Check if a segment content violates community guidelines.
 * Uses OpenAI's moderation endpoint (free).
 */
export async function moderateContent(
  content: string
): Promise<ModerationResult> {
  if (!isConfigured()) {
    // If not configured, allow all content through
    return { flagged: false };
  }

  try {
    const client = getClient();
    const response = await client.moderations.create({ input: content });
    const result = response.results[0];
    if (result.flagged) {
      const categories = Object.entries(result.categories)
        .filter(([, v]) => v)
        .map(([k]) => k)
        .join(", ");
      return { flagged: true, reason: categories || "Policy violation" };
    }
    return { flagged: false };
  } catch {
    // If moderation fails, allow content through to not block writers
    return { flagged: false };
  }
}
