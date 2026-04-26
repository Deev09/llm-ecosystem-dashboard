import type { ArxivPaper } from "./arxiv";

const LLM_KEYWORDS = new RegExp(
  [
    "\\bLLMs?\\b",
    "large language models?",
    "language models?",
    "transformers?",
    "GPT-?\\d?",
    "BERT",
    "T5",
    "Claude",
    "Gemini",
    "Llama",
    "Mistral",
    "Qwen",
    "DeepSeek",
    "in-context learning",
    "instruction[- ]tun",
    "RLHF",
    "DPO",
    "alignment",
    "RAG\\b",
    "retrieval[- ]augmented",
    "agents?\\b",
    "tool[- ]use",
    "chain[- ]of[- ]thought",
    "CoT\\b",
    "reasoning",
    "fine[- ]tun",
    "LoRA",
    "PEFT",
    "prompt(?:ing|s)?",
    "embeddings?",
    "vision[- ]language",
    "multimodal",
    "MoE\\b",
    "mixture of experts",
    "long[- ]context",
    "context length",
    "attention",
    "tokeniz",
  ].join("|"),
  "i"
);

export function isLLMRelevant(paper: ArxivPaper): boolean {
  if (paper.categories.includes("cs.CL")) return true;
  const text = `${paper.title} ${paper.abstract}`;
  return LLM_KEYWORDS.test(text);
}

export function filterRelevant(papers: ArxivPaper[]): {
  kept: ArxivPaper[];
  dropped: number;
} {
  const kept: ArxivPaper[] = [];
  let dropped = 0;
  for (const p of papers) {
    if (isLLMRelevant(p)) kept.push(p);
    else dropped++;
  }
  return { kept, dropped };
}
