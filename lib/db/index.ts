import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";

const DEFAULT_DB_PATH = path.join(process.cwd(), "data", "dashboard.db");

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;
  const dbPath = process.env.DATABASE_PATH || DEFAULT_DB_PATH;
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  ensureSchema(db);
  _db = db;
  return db;
}

export function ensureSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS papers (
      id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      arxiv_id TEXT,
      title TEXT NOT NULL,
      abstract TEXT NOT NULL,
      authors TEXT NOT NULL,
      categories TEXT NOT NULL,
      url TEXT NOT NULL,
      pdf_url TEXT,
      published_at TEXT NOT NULL,
      fetched_at TEXT NOT NULL,
      summary TEXT,
      topics TEXT,
      capabilities TEXT,
      cluster_id TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_papers_published ON papers(published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_papers_cluster ON papers(cluster_id);

    CREATE TABLE IF NOT EXISTS models (
      id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      name TEXT NOT NULL,
      author TEXT,
      url TEXT NOT NULL,
      downloads INTEGER DEFAULT 0,
      likes INTEGER DEFAULT 0,
      tags TEXT,
      pipeline_tag TEXT,
      last_modified TEXT,
      fetched_at TEXT NOT NULL,
      summary TEXT,
      capability_note TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_models_last_modified ON models(last_modified DESC);

    CREATE TABLE IF NOT EXISTS clusters (
      id TEXT PRIMARY KEY,
      run_id TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      paper_count INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_clusters_run ON clusters(run_id);

    CREATE TABLE IF NOT EXISTS ingest_runs (
      id TEXT PRIMARY KEY,
      started_at TEXT NOT NULL,
      finished_at TEXT,
      status TEXT NOT NULL,
      papers_added INTEGER DEFAULT 0,
      models_added INTEGER DEFAULT 0,
      clusters_created INTEGER DEFAULT 0,
      summarizer TEXT NOT NULL,
      error TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_runs_started ON ingest_runs(started_at DESC);
  `);
}

export type PaperRow = {
  id: string;
  source: string;
  arxiv_id: string | null;
  title: string;
  abstract: string;
  authors: string;
  categories: string;
  url: string;
  pdf_url: string | null;
  published_at: string;
  fetched_at: string;
  summary: string | null;
  topics: string | null;
  capabilities: string | null;
  cluster_id: string | null;
};

export type ModelRow = {
  id: string;
  source: string;
  name: string;
  author: string | null;
  url: string;
  downloads: number;
  likes: number;
  tags: string | null;
  pipeline_tag: string | null;
  last_modified: string | null;
  fetched_at: string;
  summary: string | null;
  capability_note: string | null;
};

export type ClusterRow = {
  id: string;
  run_id: string;
  title: string;
  summary: string;
  paper_count: number;
  created_at: string;
};

export type IngestRunRow = {
  id: string;
  started_at: string;
  finished_at: string | null;
  status: string;
  papers_added: number;
  models_added: number;
  clusters_created: number;
  summarizer: string;
  error: string | null;
};
