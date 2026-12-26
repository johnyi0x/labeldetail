import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import type { Snapshot } from "@/lib/types";

const SNAPSHOT_ROW_ID = 1;

let sqlClient: NeonQueryFunction<false, false> | null = null;
let readyPromise: Promise<void> | null = null;

export function getNeonUrl(): string | null {
  const value = process.env.neon_url?.trim();
  return value ? value : null;
}

export function toPooledNeonUrl(connectionString: string): string {
  try {
    const parsed = new URL(connectionString);
    if (
      parsed.hostname.endsWith(".neon.tech") &&
      !parsed.hostname.includes("-pooler.")
    ) {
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

function getSql(): NeonQueryFunction<false, false> {
  const neonUrl = getNeonUrl();
  if (!neonUrl) {
    throw new Error("neon_url is not set");
  }
  if (!sqlClient) {
    sqlClient = neon(toPooledNeonUrl(neonUrl));
  }
  return sqlClient;
}

async function ensureSchema(): Promise<void> {
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS labeldetail_snapshot (
      id integer PRIMARY KEY,
      generated_at timestamptz NOT NULL,
      payload jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;
}

export async function ensureNeonReady(seed: Snapshot): Promise<void> {
  if (!readyPromise) {
    readyPromise = (async () => {
      await ensureSchema();
      const sql = getSql();
      const rows = await sql`
        SELECT id FROM labeldetail_snapshot WHERE id = ${SNAPSHOT_ROW_ID} LIMIT 1
      `;
      if (rows.length === 0) {
        await sql`
          INSERT INTO labeldetail_snapshot (id, generated_at, payload)
          VALUES (${SNAPSHOT_ROW_ID}, ${seed.generatedAt}, ${JSON.stringify(seed)}::jsonb)
          ON CONFLICT (id) DO NOTHING
        `;
      }
    })().catch((error) => {
      readyPromise = null;
      throw error;
    });
  }
  await readyPromise;
}

export async function readNeonSnapshot(): Promise<Snapshot | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT payload FROM labeldetail_snapshot WHERE id = ${SNAPSHOT_ROW_ID} LIMIT 1
  `;
  const payload = rows[0]?.payload;
  if (!payload) return null;
  return (typeof payload === "string" ? JSON.parse(payload) : payload) as Snapshot;
}

export async function writeNeonSnapshot(snapshot: Snapshot): Promise<void> {
  await ensureSchema();
  const sql = getSql();
  await sql`
    INSERT INTO labeldetail_snapshot (id, generated_at, payload, updated_at)
    VALUES (${SNAPSHOT_ROW_ID}, ${snapshot.generatedAt}, ${JSON.stringify(snapshot)}::jsonb, now())
    ON CONFLICT (id) DO UPDATE SET
      generated_at = EXCLUDED.generated_at,
      payload = EXCLUDED.payload,
      updated_at = now()
  `;
}
