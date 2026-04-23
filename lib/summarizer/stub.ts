import { Summarizer, PaperInput, PaperSummary, ClusterOutput } from "./types";

const KEYWORD_TOPICS: Array<{ keyword: RegExp; topic: string }> = [
  { keyword: /retriev|RAG|augment/i, topic: "retrieval-augmented generation" },
  { keyword: /reasoning|chain[- ]of[- ]thought|CoT|step[- ]by[- ]step/i, topic: "reasoning" },
  { keyword: /agent|tool[- ]use|planning/i, topic: "agents & tool use" },
  { keyword: /multimodal|vision|image|video/i, topic: "multimodal" },
  { keyword: /alignment|RLHF|DPO|preference|safety/i, topic: "alignment & safety" },
  { keyword: /fine[- ]tun|instruction|SFT|LoRA|PEFT/i, topic: "fine-tuning" },
  { keyword: /benchmark|evaluat/i, topic: "evaluation" },
  { keyword: /efficien|quantiz|distill|sparse|MoE|mixture of experts/i, topic: "efficient inference" },
  { keyword: /long[- ]context|context length|extrapolat/i, topic: "long context" },
  { keyword: /code|program|software/i, topic: "code generation" },
  { keyword: /medic|clinical|health|law|legal|financ/i, topic: "domain applications" },
];

function firstSentences(text: string, n = 2): string {
  const parts = text.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/);
  return parts.slice(0, n).join(" ");
}

function topicsFor(text: string): string[] {
  const found = new Set<string>();
  for (const { keyword, topic } of KEYWORD_TOPICS) {
    if (keyword.test(text)) found.add(topic);
  }
  if (found.size === 0) found.add("general LLM research");
  return Array.from(found).slice(0, 3);
}

function capabilitiesFor(text: string): string[] {
  const caps: string[] = [];
  if (/state[- ]of[- ]the[- ]art|SOTA|outperform/i.test(text)) caps.push("claims SOTA");
  if (/open[- ]sourc|released|available at|github\.com/i.test(text)) caps.push("open source");
  if (/benchmark|evaluat/i.test(text)) caps.push("benchmark results");
  if (/novel|new method|propose/i.test(text)) caps.push("novel method");
  return caps;
}

export class StubSummarizer implements Summarizer {
  name = "stub";

  async summarizePaper(paper: PaperInput): Promise<PaperSummary> {
    const combined = `${paper.title}. ${paper.abstract}`;
    return {
      summary: firstSentences(paper.abstract, 2),
      topics: topicsFor(combined),
      capabilities: capabilitiesFor(combined),
    };
  }

  async clusterPapers(
    papers: Array<PaperInput & PaperSummary>
  ): Promise<ClusterOutput[]> {
    const byTopic = new Map<string, Array<PaperInput & PaperSummary>>();
    for (const p of papers) {
      const primary = p.topics[0] ?? "general LLM research";
      if (!byTopic.has(primary)) byTopic.set(primary, []);
      byTopic.get(primary)!.push(p);
    }

    const clusters: ClusterOutput[] = [];
    let i = 0;
    for (const [topic, group] of byTopic) {
      if (group.length === 0) continue;
      clusters.push({
        id: `stub-${Date.now()}-${i++}`,
        title: topic.replace(/\b\w/g, (c) => c.toUpperCase()),
        summary: `${group.length} recent paper${group.length === 1 ? "" : "s"} on ${topic}. Highlights: ${group
          .slice(0, 3)
          .map((p) => p.title)
          .join("; ")}.`,
        paperIds: group.map((p) => p.id),
      });
    }
    clusters.sort((a, b) => b.paperIds.length - a.paperIds.length);
    return clusters;
  }
}
