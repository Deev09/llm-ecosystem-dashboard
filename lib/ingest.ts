import crypto from "node:crypto";
import { fetchArxiv } from "./scrapers/arxiv";
import { fetchHuggingFace } from "./scrapers/huggingface";
import { filterRelevant } from "./scrapers/relevance";
import { getSummarizer } from "./summarizer";
import {
  upsertPaper,
  updatePaperSummary,
  assignPaperCluster,
  getUnsummarizedPapers,
  getRecentPapers,
  upsertModel,
  insertCluster,
  insertRun,
  finishRun,
} from "./db/queries";

export type IngestResult = {
  runId: string;
  summarizer: string;
  papersAdded: number;
  modelsAdded: number;
  clustersCreated: number;
  durationMs: number;
};

export type IngestOptions = {
  sinceHours?: number;
  maxPapers?: number;
  maxModels?: number;
  clusterWindow?: number;
};

export async function runIngest(options: IngestOptions = {}): Promise<IngestResult> {
  const started = Date.now();
  const runId = `run_${new Date().toISOString().replace(/[:.]/g, "-")}`;
  const summarizer = getSummarizer();

  insertRun({
    id: runId,
    started_at: new Date(started).toISOString(),
    status: "running",
    summarizer: summarizer.name,
  });

  let papersAdded = 0;
  let modelsAdded = 0;
  let clustersCreated = 0;

  try {
    // 1. Scrape ArXiv + drop non-LLM noise
    const allArxivPapers = await fetchArxiv({
      sinceHours: options.sinceHours ?? 96,
      maxResults: options.maxPapers ?? 80,
    });
    const { kept: arxivPapers, dropped } = filterRelevant(allArxivPapers);
    if (dropped > 0) {
      console.log(`relevance filter: kept ${arxivPapers.length}, dropped ${dropped}`);
    }
    const fetchedAt = new Date().toISOString();
    for (const p of arxivPapers) {
      upsertPaper({
        id: p.id,
        source: "arxiv",
        arxiv_id: p.arxivId,
        title: p.title,
        abstract: p.abstract,
        authors: JSON.stringify(p.authors),
        categories: JSON.stringify(p.categories),
        url: p.url,
        pdf_url: p.pdfUrl,
        published_at: p.publishedAt,
        fetched_at: fetchedAt,
      });
      papersAdded++;
    }

    // 2. Scrape Hugging Face
    const hfModels = await fetchHuggingFace({ limit: options.maxModels ?? 40 });
    for (const m of hfModels) {
      upsertModel({
        id: m.id,
        source: "huggingface",
        name: m.modelId,
        author: m.author,
        url: m.url,
        downloads: m.downloads,
        likes: m.likes,
        tags: JSON.stringify(m.tags),
        pipeline_tag: m.pipelineTag,
        last_modified: m.lastModified,
        fetched_at: fetchedAt,
      });
      modelsAdded++;
    }

    // 3. Summarize new papers
    const unsummarized = getUnsummarizedPapers(options.maxPapers ?? 80);
    for (const p of unsummarized) {
      try {
        const summary = await summarizer.summarizePaper({
          id: p.id,
          title: p.title,
          abstract: p.abstract,
          authors: JSON.parse(p.authors),
          categories: JSON.parse(p.categories),
        });
        updatePaperSummary(p.id, summary.summary, summary.topics, summary.capabilities);
      } catch (err) {
        console.error(`summarize failed for ${p.id}:`, err);
      }
    }

    // 4. Cluster recent summarized papers
    const window = options.clusterWindow ?? 60;
    const recent = getRecentPapers(window).filter((p) => p.summary);
    if (recent.length > 0) {
      const clusters = await summarizer.clusterPapers(
        recent.map((p) => ({
          id: p.id,
          title: p.title,
          abstract: p.abstract,
          authors: JSON.parse(p.authors),
          categories: JSON.parse(p.categories),
          summary: p.summary!,
          topics: p.topics ? JSON.parse(p.topics) : [],
          capabilities: p.capabilities ? JSON.parse(p.capabilities) : [],
        }))
      );
      console.log(`clustering: input=${recent.length} papers, output=${clusters.length} clusters`);
      const now = new Date().toISOString();
      for (const c of clusters) {
        const clusterId = `${runId}_${c.id || crypto.randomUUID().slice(0, 8)}`;
        insertCluster({
          id: clusterId,
          run_id: runId,
          title: c.title,
          summary: c.summary,
          paper_count: c.paperIds.length,
          created_at: now,
        });
        for (const pid of c.paperIds) assignPaperCluster(pid, clusterId);
        clustersCreated++;
      }
    }

    finishRun(runId, "completed", {
      papers_added: papersAdded,
      models_added: modelsAdded,
      clusters_created: clustersCreated,
    });

    return {
      runId,
      summarizer: summarizer.name,
      papersAdded,
      modelsAdded,
      clustersCreated,
      durationMs: Date.now() - started,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    finishRun(
      runId,
      "failed",
      { papers_added: papersAdded, models_added: modelsAdded, clusters_created: clustersCreated },
      msg
    );
    throw err;
  }
}
