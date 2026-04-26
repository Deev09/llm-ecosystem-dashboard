import "dotenv/config";
import { getSummarizer } from "../lib/summarizer";

async function main() {
  const s = getSummarizer();
  console.log("Backend:", s.name);

  const fakePapers = [
    {
      id: "test:1",
      title: "Sparse Mixture-of-Experts Routing for Long-Context LLMs",
      abstract:
        "We propose a sparse MoE routing scheme that scales transformer context length to 1M tokens with constant memory per token. Experiments on 7B and 70B base models show 2.3x throughput at 256k context and SOTA on RULER and InfiniBench. Weights and code released.",
      authors: ["A. Researcher", "B. Coauthor"],
      categories: ["cs.CL", "cs.LG"],
    },
    {
      id: "test:2",
      title: "TOOL-R1: Self-Verifying Tool Use via Reinforcement Learning",
      abstract:
        "We train an LLM agent that learns to verify its own tool outputs through RL on synthetic trajectories. The resulting model improves SWE-bench Verified by 11 points and reduces hallucinated function calls by 60% across BFCL and ToolBench.",
      authors: ["C. Author"],
      categories: ["cs.AI"],
    },
  ];

  console.log("\n--- summarize ---");
  const summaries = [];
  for (const p of fakePapers) {
    const t0 = Date.now();
    const r = await s.summarizePaper(p);
    console.log(`(${Date.now() - t0}ms) ${p.id}:`, r);
    summaries.push({ ...p, ...r });
  }

  console.log("\n--- cluster ---");
  const t0 = Date.now();
  const clusters = await s.clusterPapers(summaries);
  console.log(`(${Date.now() - t0}ms)`, JSON.stringify(clusters, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
