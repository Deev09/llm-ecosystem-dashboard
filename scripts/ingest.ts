import "dotenv/config";
import { runIngest, IngestOptions } from "../lib/ingest";

const options: IngestOptions = {};
if (process.env.MAX_PAPERS) options.maxPapers = Number(process.env.MAX_PAPERS);
if (process.env.MAX_MODELS) options.maxModels = Number(process.env.MAX_MODELS);
if (process.env.SINCE_HOURS) options.sinceHours = Number(process.env.SINCE_HOURS);
if (process.env.CLUSTER_WINDOW) options.clusterWindow = Number(process.env.CLUSTER_WINDOW);

async function main() {
  console.log("Starting ingest with options:", options);
  const result = await runIngest(options);
  console.log("Done:", result);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
