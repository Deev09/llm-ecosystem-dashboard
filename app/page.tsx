import {
  getLatestClusters,
  getPapersInCluster,
  getRecentPapers,
  getRecentModels,
  getLatestRun,
} from "@/lib/db/queries";
import { ClusterSection } from "@/components/ClusterSection";
import { ModelCard } from "@/components/ModelCard";
import { PaperCard } from "@/components/PaperCard";

export const dynamic = "force-dynamic";

function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "never";
  const diffMs = Date.now() - new Date(iso).getTime();
  const hours = Math.floor(diffMs / 3_600_000);
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function HomePage() {
  const clusters = getLatestClusters();
  const models = getRecentModels(24);
  const run = getLatestRun();
  const unclustered = getRecentPapers(15).filter((p) => !p.cluster_id);

  const empty = clusters.length === 0 && models.length === 0;

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="border-b border-black/10 pb-6 dark:border-white/10">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">LLM Ecosystem Intelligence</h1>
            <p className="mt-1 text-sm text-ink/60 dark:text-paper/60">
              Daily digest of ArXiv (cs.CL / cs.LG / cs.AI) and Hugging Face, clustered and summarized.
            </p>
          </div>
          <div className="text-right text-xs font-mono text-ink/50 dark:text-paper/50">
            <div>last run: {timeAgo(run?.started_at)}</div>
            <div>via: {run?.summarizer ?? "—"}</div>
          </div>
        </div>
      </header>

      {empty ? (
        <EmptyState />
      ) : (
        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_280px]">
          <div className="space-y-12">
            {clusters.map((c) => (
              <ClusterSection key={c.id} cluster={c} papers={getPapersInCluster(c.id)} />
            ))}

            {unclustered.length > 0 && (
              <section className="space-y-4">
                <header className="border-l-2 border-ink/30 pl-4 dark:border-paper/30">
                  <h2 className="text-xl font-bold">Other recent papers</h2>
                  <p className="text-sm text-ink/60 dark:text-paper/60">
                    Not yet clustered in the latest run.
                  </p>
                </header>
                <div className="grid gap-3 md:grid-cols-2">
                  {unclustered.map((p) => (
                    <PaperCard key={p.id} paper={p} />
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-ink/60 dark:text-paper/60">
              Trending models
            </h2>
            <div className="space-y-2">
              {models.map((m) => (
                <ModelCard key={m.id} model={m} />
              ))}
            </div>
          </aside>
        </div>
      )}

      <footer className="mt-16 border-t border-black/10 pt-6 text-xs text-ink/50 dark:border-white/10 dark:text-paper/50">
        Sources: arxiv.org · huggingface.co · Claude summarization
      </footer>
    </main>
  );
}

function EmptyState() {
  return (
    <div className="mt-20 rounded-xl border border-dashed border-ink/20 p-10 text-center dark:border-paper/20">
      <h2 className="text-lg font-semibold">No data yet.</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-ink/60 dark:text-paper/60">
        Run your first ingest to populate the dashboard:
      </p>
      <pre className="mx-auto mt-4 w-fit rounded bg-ink/5 px-4 py-2 text-xs dark:bg-paper/10">
        npm run ingest
      </pre>
    </div>
  );
}
