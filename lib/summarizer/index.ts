import { Summarizer } from "./types";
import { StubSummarizer } from "./stub";
import { ClaudeSummarizer } from "./claude";

export * from "./types";

export function getSummarizer(): Summarizer {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (key) {
    return new ClaudeSummarizer({ apiKey: key });
  }
  return new StubSummarizer();
}
