import type { ClusterRow, PaperRow } from "@/lib/db";
import { PaperCard } from "./PaperCard";

export function ClusterSection({
  cluster,
  papers,
}: {
  cluster: ClusterRow;
  papers: PaperRow[];
}) {
  return (
    <section className="space-y-4">
      <header className="border-l-2 border-accent pl-4">
        <div className="flex items-baseline gap-3">
          <h2 className="text-xl font-bold">{cluster.title}</h2>
          <span className="text-xs font-mono text-ink/50 dark:text-paper/50">
            {cluster.paper_count} paper{cluster.paper_count === 1 ? "" : "s"}
          </span>
        </div>
        <p className="mt-1 text-sm text-ink/70 dark:text-paper/70">{cluster.summary}</p>
      </header>
      <div className="grid gap-3 md:grid-cols-2">
        {papers.map((p) => (
          <PaperCard key={p.id} paper={p} />
        ))}
      </div>
    </section>
  );
}
