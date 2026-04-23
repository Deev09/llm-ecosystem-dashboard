import Anthropic from "@anthropic-ai/sdk";
import { Summarizer, PaperInput, PaperSummary, ClusterOutput } from "./types";

const DEFAULT_MODEL = "claude-opus-4-7";

export class ClaudeSummarizer implements Summarizer {
  name = "claude";
  private client: Anthropic;
  private model: string;

  constructor(opts: { apiKey: string; model?: string }) {
    this.client = new Anthropic({ apiKey: opts.apiKey });
    this.model = opts.model || process.env.ANTHROPIC_MODEL || DEFAULT_MODEL;
  }

  async summarizePaper(paper: PaperInput): Promise<PaperSummary> {
    const prompt = `You are building a public-facing daily digest of LLM research. Summarize this paper for a technical audience (ML engineers, researchers) in ONE tight paragraph (≤60 words) that captures the actual contribution, not just the topic.

Title: ${paper.title}
Categories: ${paper.categories.join(", ")}
Abstract: ${paper.abstract}

Respond in strict JSON with this shape:
{
  "summary": "one-paragraph summary",
  "topics": ["2-4 short topic tags, lowercase, e.g. 'retrieval', 'long-context'"],
  "capabilities": ["0-3 concrete capability claims if present, e.g. 'SOTA on MMLU', 'open weights released', 'runs on consumer GPU'"]
}

Output only the JSON, no prose.`;

    const res = await this.client.messages.create({
      model: this.model,
      max_tokens: 600,
      messages: [{ role: "user", content: prompt }],
    });
    const text = res.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");
    return parseJson<PaperSummary>(text, {
      summary: paper.abstract.slice(0, 240),
      topics: [],
      capabilities: [],
    });
  }

  async clusterPapers(
    papers: Array<PaperInput & PaperSummary>
  ): Promise<ClusterOutput[]> {
    if (papers.length === 0) return [];
    const compact = papers.map((p) => ({
      id: p.id,
      title: p.title,
      summary: p.summary,
      topics: p.topics,
    }));

    const prompt = `You are clustering ${compact.length} recent LLM papers for a daily digest. Group them into 3–7 meaningful thematic clusters. Each cluster should have a punchy title and a 1–2 sentence summary of the shared thread and why it matters.

Papers (JSON):
${JSON.stringify(compact, null, 2)}

Respond in strict JSON as an array:
[
  {
    "id": "short-slug",
    "title": "Cluster title",
    "summary": "1-2 sentence summary of the shared thread",
    "paperIds": ["id1", "id2", ...]
  }
]

Rules:
- Every paperId must appear exactly once across all clusters.
- Prefer 4-6 clusters unless the papers are highly homogeneous.
- Output only the JSON array, no prose.`;

    const res = await this.client.messages.create({
      model: this.model,
      max_tokens: 2000,
      messages: [{ role: "user", content: prompt }],
    });
    const text = res.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");
    return parseJson<ClusterOutput[]>(text, []);
  }
}

function parseJson<T>(text: string, fallback: T): T {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = (fenced ? fenced[1] : text).trim();
  try {
    return JSON.parse(raw) as T;
  } catch {
    const firstBrace = raw.search(/[\[{]/);
    const lastBrace = Math.max(raw.lastIndexOf("]"), raw.lastIndexOf("}"));
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        return JSON.parse(raw.slice(firstBrace, lastBrace + 1)) as T;
      } catch {
        // fallthrough
      }
    }
    return fallback;
  }
}
