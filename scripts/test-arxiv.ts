import { fetchArxiv } from "../lib/scrapers/arxiv";
import { filterRelevant } from "../lib/scrapers/relevance";

async function main() {
  const sinceHours = Number(process.env.SINCE_HOURS || 168);
  const maxResults = Number(process.env.MAX_PAPERS || 15);
  console.log(`fetching arxiv with sinceHours=${sinceHours} maxResults=${maxResults}`);
  const papers = await fetchArxiv({ maxResults, sinceHours });
  console.log(`got ${papers.length} papers`);
  papers.slice(0, 5).forEach((p) => console.log(" -", p.publishedAt, "|", p.title.slice(0, 70)));
  const { kept, dropped } = filterRelevant(papers);
  console.log(`relevance: kept ${kept.length}, dropped ${dropped}`);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
