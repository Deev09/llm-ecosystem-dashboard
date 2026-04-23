import "dotenv/config";
import { getDb } from "../lib/db";

const db = getDb();
const tables = db
  .prepare(`SELECT name FROM sqlite_master WHERE type='table' ORDER BY name`)
  .all() as { name: string }[];
console.log("Database initialized at", process.env.DATABASE_PATH || "./data/dashboard.db");
console.log("Tables:", tables.map((t) => t.name).join(", "));
