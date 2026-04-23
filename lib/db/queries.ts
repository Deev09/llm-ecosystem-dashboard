import { getDb, PaperRow, ModelRow, ClusterRow, IngestRunRow } from "./index";

export function upsertPaper(p: Omit<PaperRow, "summary" | "topics" | "capabilities" | "cluster_id"> & Partial<Pick<PaperRow, "summary" | "topics" | "capabilities" | "cluster_id">>): void {
  getDb()
    .prepare(
      `INSERT INTO papers (id, source, arxiv_id, title, abstract, authors, categories, url, pdf_url, published_at, fetched_at, summary, topics, capabilities, cluster_id)
       VALUES (@id, @source, @arxiv_id, @title, @abstract, @authors, @categories, @url, @pdf_url, @published_at, @fetched_at, @summary, @topics, @capabilities, @cluster_id)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title,
         abstract = excluded.abstract,
         authors = excluded.authors,
         categories = excluded.categories,
         url = excluded.url,
         pdf_url = excluded.pdf_url,
         published_at = excluded.published_at,
         fetched_at = excluded.fetched_at`
    )
    .run({
      summary: null,
      topics: null,
      capabilities: null,
      cluster_id: null,
      ...p,
    });
}

export function updatePaperSummary(
  id: string,
  summary: string,
  topics: string[],
  capabilities: string[]
): void {
  getDb()
    .prepare(
      `UPDATE papers SET summary = ?, topics = ?, capabilities = ? WHERE id = ?`
    )
    .run(summary, JSON.stringify(topics), JSON.stringify(capabilities), id);
}

export function assignPaperCluster(paperId: string, clusterId: string): void {
  getDb().prepare(`UPDATE papers SET cluster_id = ? WHERE id = ?`).run(clusterId, paperId);
}

export function getUnsummarizedPapers(limit = 50): PaperRow[] {
  return getDb()
    .prepare(`SELECT * FROM papers WHERE summary IS NULL ORDER BY published_at DESC LIMIT ?`)
    .all(limit) as PaperRow[];
}

export function getRecentPapers(limit = 100): PaperRow[] {
  return getDb()
    .prepare(`SELECT * FROM papers ORDER BY published_at DESC LIMIT ?`)
    .all(limit) as PaperRow[];
}

export function getPapersInCluster(clusterId: string): PaperRow[] {
  return getDb()
    .prepare(`SELECT * FROM papers WHERE cluster_id = ? ORDER BY published_at DESC`)
    .all(clusterId) as PaperRow[];
}

export function upsertModel(m: Omit<ModelRow, "summary" | "capability_note"> & Partial<Pick<ModelRow, "summary" | "capability_note">>): void {
  getDb()
    .prepare(
      `INSERT INTO models (id, source, name, author, url, downloads, likes, tags, pipeline_tag, last_modified, fetched_at, summary, capability_note)
       VALUES (@id, @source, @name, @author, @url, @downloads, @likes, @tags, @pipeline_tag, @last_modified, @fetched_at, @summary, @capability_note)
       ON CONFLICT(id) DO UPDATE SET
         downloads = excluded.downloads,
         likes = excluded.likes,
         tags = excluded.tags,
         pipeline_tag = excluded.pipeline_tag,
         last_modified = excluded.last_modified,
         fetched_at = excluded.fetched_at`
    )
    .run({ summary: null, capability_note: null, ...m });
}

export function getRecentModels(limit = 40): ModelRow[] {
  return getDb()
    .prepare(`SELECT * FROM models ORDER BY COALESCE(last_modified, fetched_at) DESC LIMIT ?`)
    .all(limit) as ModelRow[];
}

export function insertCluster(c: ClusterRow): void {
  getDb()
    .prepare(
      `INSERT INTO clusters (id, run_id, title, summary, paper_count, created_at)
       VALUES (@id, @run_id, @title, @summary, @paper_count, @created_at)`
    )
    .run(c);
}

export function getLatestClusters(): ClusterRow[] {
  const row = getDb()
    .prepare(`SELECT run_id FROM clusters ORDER BY created_at DESC LIMIT 1`)
    .get() as { run_id: string } | undefined;
  if (!row) return [];
  return getDb()
    .prepare(`SELECT * FROM clusters WHERE run_id = ? ORDER BY paper_count DESC`)
    .all(row.run_id) as ClusterRow[];
}

export function insertRun(run: Omit<IngestRunRow, "finished_at" | "papers_added" | "models_added" | "clusters_created" | "error">): void {
  getDb()
    .prepare(
      `INSERT INTO ingest_runs (id, started_at, finished_at, status, papers_added, models_added, clusters_created, summarizer, error)
       VALUES (@id, @started_at, NULL, @status, 0, 0, 0, @summarizer, NULL)`
    )
    .run(run);
}

export function finishRun(
  id: string,
  status: string,
  counts: { papers_added: number; models_added: number; clusters_created: number },
  error?: string
): void {
  getDb()
    .prepare(
      `UPDATE ingest_runs SET finished_at = ?, status = ?, papers_added = ?, models_added = ?, clusters_created = ?, error = ? WHERE id = ?`
    )
    .run(
      new Date().toISOString(),
      status,
      counts.papers_added,
      counts.models_added,
      counts.clusters_created,
      error ?? null,
      id
    );
}

export function getLatestRun(): IngestRunRow | undefined {
  return getDb()
    .prepare(`SELECT * FROM ingest_runs ORDER BY started_at DESC LIMIT 1`)
    .get() as IngestRunRow | undefined;
}
