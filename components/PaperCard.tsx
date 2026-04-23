import type { PaperRow } from "@/lib/db";

export function PaperCard({ paper }: { paper: PaperRow }) {
  const authors: string[] = paper.authors ? JSON.parse(paper.authors) : [];
  const topics: string[] = paper.topics ? JSON.parse(paper.topics) : [];
  const capabilities: string[] = paper.capabilities ? JSON.parse(paper.capabilities) : [];
  const authorLine =
    authors.slice(0, 3).join(", ") + (authors.length > 3 ? ` +${authors.length - 3}` : "");

  return (
    <article className="rounded-lg border border-black/10 bg-white/60 p-4 transition hover:border-accent/60 dark:border-white/10 dark:bg-white/5">
      <a href={paper.url} target="_blank" rel="noreferrer" className="group block">
        <h3 className="text-base font-semibold leading-snug text-ink group-hover:text-accent dark:text-paper">
          {paper.title}
        </h3>
      </a>
      <div className="mt-1 text-xs text-ink/60 dark:text-paper/60">
        {authorLine} · {new Date(paper.published_at).toLocaleDateString()}
      </div>
      {paper.summary && (
        <p className="mt-3 text-sm leading-relaxed text-ink/80 dark:text-paper/80">{paper.summary}</p>
      )}
      {(topics.length > 0 || capabilities.length > 0) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {topics.map((t) => (
            <span
              key={`t-${t}`}
              className="rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent"
            >
              {t}
            </span>
          ))}
          {capabilities.map((c) => (
            <span
              key={`c-${c}`}
              className="rounded-full border border-ink/15 px-2 py-0.5 text-[11px] text-ink/70 dark:border-paper/15 dark:text-paper/70"
            >
              {c}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}
