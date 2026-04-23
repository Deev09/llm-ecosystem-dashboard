import { NextResponse } from "next/server";
import {
  getLatestClusters,
  getPapersInCluster,
  getRecentPapers,
  getRecentModels,
  getLatestRun,
} from "@/lib/db/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const clusters = getLatestClusters();
  const papersByCluster: Record<string, ReturnType<typeof getPapersInCluster>> = {};
  for (const c of clusters) papersByCluster[c.id] = getPapersInCluster(c.id);

  return NextResponse.json({
    run: getLatestRun(),
    clusters,
    papersByCluster,
    unclustered: getRecentPapers(20).filter((p) => !p.cluster_id),
    models: getRecentModels(30),
  });
}
