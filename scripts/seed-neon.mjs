import { neon } from "@neondatabase/serverless";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SNAPSHOT_PATH = path.join(ROOT, "data", "snapshot.json");

function toPooledNeonUrl(connectionString) {
  try {
    const parsed = new URL(connectionString);
    if (parsed.hostname.endsWith(".neon.tech") && !parsed.hostname.includes("-pooler.")) {
      parsed.hostname = parsed.hostname.replace(/^(ep-[^.]+)\./, "$1-pooler.");
    }
    if (!parsed.searchParams.has("sslmode")) {
      parsed.searchParams.set("sslmode", "require");
    }
    return parsed.toString();
  } catch {
    return connectionString;
  }
}

const neonUrl = process.env.neon_url?.trim();
if (!neonUrl) {
  console.error("Set neon_url before running npm run seed-neon.");
  process.exit(1);
}

const snapshot = JSON.parse(await readFile(SNAPSHOT_PATH, "utf8"));
const sql = neon(toPooledNeonUrl(neonUrl));

await sql`
  CREATE TABLE IF NOT EXISTS labeldetail_snapshot (
    id integer PRIMARY KEY,
    generated_at timestamptz NOT NULL,
    payload jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
  )
`;

await sql`
  INSERT INTO labeldetail_snapshot (id, generated_at, payload, updated_at)
  VALUES (1, ${snapshot.generatedAt}, ${JSON.stringify(snapshot)}::jsonb, now())
  ON CONFLICT (id) DO UPDATE SET
    generated_at = EXCLUDED.generated_at,
    payload = EXCLUDED.payload,
    updated_at = now()
`;

console.log(`Seeded Neon with ${snapshot.cards.length} cards from snapshot.json`);
