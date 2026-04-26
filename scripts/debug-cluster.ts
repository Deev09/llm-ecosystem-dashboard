import { spawnSync } from "node:child_process";
import { getDb } from "../lib/db";

const db = getDb();
const papers = db
  .prepare("SELECT id, title, summary, topics FROM papers WHERE summary IS NOT NULL ORDER BY published_at DESC")
  .all() as Array<{ id: string; title: string; summary: string; topics: string }>;

const compact = papers.map((p) => ({
  id: p.id,
  title: p.title,
  summary: p.summary,
  topics: p.topics ? JSON.parse(p.topics) : [],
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

console.log(`prompt size: ${prompt.length} chars, ${compact.length} papers`);
const t0 = Date.now();
const r = spawnSync("claude", ["-p", "--output-format", "json"], {
  input: prompt,
  encoding: "utf8",
  timeout: 180_000,
  maxBuffer: 16 * 1024 * 1024,
});
console.log(`exit: ${r.status}, elapsed: ${Date.now() - t0}ms`);
console.log("STDERR:", r.stderr?.slice(0, 500));
console.log("STDOUT first 800:", r.stdout.slice(0, 800));
console.log("STDOUT last 800:", r.stdout.slice(-800));

try {
  const parsed = JSON.parse(r.stdout);
  console.log("\n--- parsed envelope ---");
  console.log("is_error:", parsed.is_error);
  console.log("subtype:", parsed.subtype);
  console.log("result preview:", typeof parsed.result === "string" ? parsed.result.slice(0, 600) : parsed.result);
} catch (e) {
  console.log("envelope not valid JSON");
}
