import type { ModelRow } from "@/lib/db";

function fmtNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export function ModelCard({ model }: { model: ModelRow }) {
  const tags: string[] = model.tags ? JSON.parse(model.tags) : [];
  const relevantTags = tags
    .filter((t) => !t.startsWith("license:") && !t.startsWith("region:") && !t.startsWith("dataset:"))
    .slice(0, 4);

  return (
    <a
      href={model.url}
      target="_blank"
      rel="noreferrer"
      className="group block rounded-lg border border-black/10 bg-white/60 p-3 transition hover:border-accent/60 dark:border-white/10 dark:bg-white/5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate font-mono text-sm font-medium group-hover:text-accent">
            {model.name}
          </div>
          {model.pipeline_tag && (
            <div className="text-[11px] text-ink/50 dark:text-paper/50">{model.pipeline_tag}</div>
          )}
        </div>
        <div className="whitespace-nowrap text-right text-[11px] text-ink/60 dark:text-paper/60">
          <div>↓ {fmtNum(model.downloads)}</div>
          <div>♥ {fmtNum(model.likes)}</div>
        </div>
      </div>
      {relevantTags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {relevantTags.map((t) => (
            <span
              key={t}
              className="rounded bg-ink/5 px-1.5 py-0.5 text-[10px] text-ink/70 dark:bg-paper/10 dark:text-paper/70"
            >
              {t}
            </span>
          ))}
        </div>
      )}
    </a>
  );
}
