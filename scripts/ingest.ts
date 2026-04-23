import "dotenv/config";
import { runIngest } from "../lib/ingest";

async function main() {
  console.log("Starting ingest…");
  const result = await runIngest();
  console.log("Done:", result);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
