export type HFModel = {
  id: string;
  modelId: string;
  author: string | null;
  url: string;
  downloads: number;
  likes: number;
  tags: string[];
  pipelineTag: string | null;
  lastModified: string | null;
};

const HF_API = "https://huggingface.co/api/models";

export async function fetchHuggingFace(options: {
  limit?: number;
  sort?: "trendingScore" | "downloads" | "likes" | "lastModified";
} = {}): Promise<HFModel[]> {
  const limit = options.limit ?? 40;
  const sort = options.sort ?? "trendingScore";
  const url = `${HF_API}?limit=${limit}&sort=${sort}&direction=-1&full=true`;

  const res = await fetch(url, { headers: { "User-Agent": "llm-ecosystem-dashboard/0.1" } });
  if (!res.ok) {
    throw new Error(`Hugging Face fetch failed: ${res.status} ${res.statusText}`);
  }
  const data = (await res.json()) as Array<{
    id: string;
    author?: string;
    downloads?: number;
    likes?: number;
    tags?: string[];
    pipeline_tag?: string;
    lastModified?: string;
  }>;

  return data.map((m) => {
    const [maybeAuthor, maybeName] = m.id.includes("/") ? m.id.split("/") : [null, m.id];
    return {
      id: `hf:${m.id}`,
      modelId: m.id,
      author: m.author ?? maybeAuthor ?? null,
      url: `https://huggingface.co/${m.id}`,
      downloads: m.downloads ?? 0,
      likes: m.likes ?? 0,
      tags: m.tags ?? [],
      pipelineTag: m.pipeline_tag ?? null,
      lastModified: m.lastModified ?? null,
    };
  });
}
