export type PaperInput = {
  id: string;
  title: string;
  abstract: string;
  authors: string[];
  categories: string[];
};

export type PaperSummary = {
  summary: string;
  topics: string[];
  capabilities: string[];
};

export type ClusterOutput = {
  id: string;
  title: string;
  summary: string;
  paperIds: string[];
};

export interface Summarizer {
  name: string;
  summarizePaper(paper: PaperInput): Promise<PaperSummary>;
  clusterPapers(
    papers: Array<PaperInput & PaperSummary>
  ): Promise<ClusterOutput[]>;
}
