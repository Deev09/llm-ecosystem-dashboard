import { XMLParser } from "fast-xml-parser";

export type ArxivPaper = {
  id: string;
  arxivId: string;
  title: string;
  abstract: string;
  authors: string[];
  categories: string[];
  url: string;
  pdfUrl: string | null;
  publishedAt: string;
};

const ARXIV_API = "http://export.arxiv.org/api/query";
const DEFAULT_CATEGORIES = ["cs.CL", "cs.LG", "cs.AI"];

async function fetchWithRetry(url: string, attempts = 4): Promise<string> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "llm-ecosystem-dashboard/0.1" },
      });
      if (res.status === 429 || res.status === 503) {
        const wait = 3000 * Math.pow(2, i);
        await new Promise((r) => setTimeout(r, wait));
        continue;
      }
      if (!res.ok) {
        throw new Error(`ArXiv fetch failed: ${res.status} ${res.statusText}`);
      }
      return await res.text();
    } catch (err) {
      lastErr = err;
      if (i === attempts - 1) break;
      await new Promise((r) => setTimeout(r, 3000 * Math.pow(2, i)));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("ArXiv fetch failed after retries");
}

export async function fetchArxiv(options: {
  categories?: string[];
  maxResults?: number;
  sinceHours?: number;
} = {}): Promise<ArxivPaper[]> {
  const categories = options.categories ?? DEFAULT_CATEGORIES;
  const maxResults = options.maxResults ?? 80;
  const sinceHours = options.sinceHours ?? 96;

  const query = categories.map((c) => `cat:${c}`).join("+OR+");
  const url = `${ARXIV_API}?search_query=${query}&sortBy=submittedDate&sortOrder=descending&max_results=${maxResults}`;

  const xml = await fetchWithRetry(url);

  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
    isArray: (name) => ["entry", "author", "category", "link"].includes(name),
  });
  const parsed = parser.parse(xml);
  const entries = parsed?.feed?.entry ?? [];

  const cutoff = Date.now() - sinceHours * 60 * 60 * 1000;
  const papers: ArxivPaper[] = [];

  for (const entry of entries) {
    const idUrl: string = entry.id;
    const arxivId = idUrl.split("/abs/")[1]?.split("v")[0] ?? idUrl;
    const publishedAt = entry.published as string;
    if (new Date(publishedAt).getTime() < cutoff) continue;

    const title = (entry.title as string).replace(/\s+/g, " ").trim();
    const abstract = (entry.summary as string).replace(/\s+/g, " ").trim();
    const authors = (entry.author as Array<{ name: string }>).map((a) => a.name);
    const categoriesAll = (entry.category as Array<{ "@_term": string }>).map(
      (c) => c["@_term"]
    );
    const links = (entry.link as Array<{ "@_href": string; "@_title"?: string; "@_rel"?: string }>) ?? [];
    const pdfUrl = links.find((l) => l["@_title"] === "pdf")?.["@_href"] ?? null;
    const htmlUrl = links.find((l) => l["@_rel"] === "alternate")?.["@_href"] ?? idUrl;

    papers.push({
      id: `arxiv:${arxivId}`,
      arxivId,
      title,
      abstract,
      authors,
      categories: categoriesAll,
      url: htmlUrl,
      pdfUrl,
      publishedAt,
    });
  }

  return papers;
}
