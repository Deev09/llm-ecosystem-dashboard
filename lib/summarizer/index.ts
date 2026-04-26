import { Summarizer } from "./types";
import { StubSummarizer } from "./stub";
import { ClaudeSummarizer } from "./claude";
import { ClaudeCodeSummarizer } from "./claude-code";

export * from "./types";

type Backend = "stub" | "claude-api" | "claude-code";

function explicitBackend(): Backend | null {
  const v = process.env.SUMMARIZER?.trim().toLowerCase();
  if (v === "stub" || v === "claude-api" || v === "claude-code") return v;
  return null;
}

export function getSummarizer(): Summarizer {
  const explicit = explicitBackend();
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();

  if (explicit === "stub") return new StubSummarizer();
  if (explicit === "claude-api") {
    if (!apiKey) throw new Error("SUMMARIZER=claude-api requires ANTHROPIC_API_KEY");
    return new ClaudeSummarizer({ apiKey });
  }
  if (explicit === "claude-code") {
    if (!ClaudeCodeSummarizer.isAvailable()) {
      throw new Error("SUMMARIZER=claude-code but `claude` binary not found in PATH");
    }
    return new ClaudeCodeSummarizer();
  }

  // Auto-detect: prefer API key (faster, more parallel), fall back to claude-code,
  // then stub.
  if (apiKey) return new ClaudeSummarizer({ apiKey });
  if (ClaudeCodeSummarizer.isAvailable()) return new ClaudeCodeSummarizer();
  return new StubSummarizer();
}
