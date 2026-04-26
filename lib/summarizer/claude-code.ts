import { spawnSync } from "node:child_process";
import { Summarizer, PaperInput, PaperSummary, ClusterOutput } from "./types";

export class ClaudeCodeSummarizer implements Summarizer {
  name = "claude-code";
  private command: string;
  private timeoutMs: number;

  constructor(opts: { command?: string; timeoutMs?: number } = {}) {
    this.command = opts.command || process.env.CLAUDE_CODE_BIN || "claude";
    this.timeoutMs = opts.timeoutMs ?? 120_000;
  }

  static isAvailable(command = process.env.CLAUDE_CODE_BIN || "claude"): boolean {
    const which = spawnSync("which", [command], { encoding: "utf8" });
    return which.status === 0 && which.stdout.trim().length > 0;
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

Output ONLY the JSON, no prose, no code fences.`;

    const text = this.runClaude(prompt);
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
- Prefer 4-6 clusters unless papers are highly homogeneous.
- Output ONLY the JSON array, no prose, no code fences.`;

    const text = this.runClaude(prompt);
    return parseJson<ClusterOutput[]>(text, []);
  }

  private runClaude(prompt: string): string {
    const result = spawnSync(
      this.command,
      ["-p", "--output-format", "json"],
      {
        input: prompt,
        encoding: "utf8",
        timeout: this.timeoutMs,
        maxBuffer: 16 * 1024 * 1024,
      }
    );

    if (result.error) {
      throw new Error(`claude exec failed: ${result.error.message}`);
    }
    if (result.status !== 0) {
      throw new Error(
        `claude exited with status ${result.status}: ${result.stderr || result.stdout}`
      );
    }

    try {
      const parsed = JSON.parse(result.stdout);
      if (parsed.is_error) {
        throw new Error(`claude reported error: ${parsed.result || "unknown"}`);
      }
      return typeof parsed.result === "string" ? parsed.result : result.stdout;
    } catch (err) {
      if (err instanceof SyntaxError) return result.stdout;
      throw err;
    }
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
