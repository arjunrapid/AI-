import { SCHEMA } from "./schema";

type Row = Record<string, any>;
type Db = { query(text: string, params?: unknown[]): Promise<{ rows: Row[] }> };

async function open(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: pg } = await import("pg");
    pg.types.setTypeParser(1082, (v) => v); // keep dates as YYYY-MM-DD, free of time zones
    const pool = new pg.Pool({ connectionString: url, max: 5 });
    // One starter at a time: "create if not exists" can still collide when two servers boot together.
    const client = await pool.connect();
    try {
      await client.query("select pg_advisory_lock(715001)");
      try { await client.query(SCHEMA); } finally { await client.query("select pg_advisory_unlock(715001)"); }
    } finally { client.release(); }
    return { query: (t, p) => pool.query(t, p as any[]) };
  }
  if (process.env.NODE_ENV === "production" && process.env.DEMO_MODE !== "1") {
    throw new Error("DATABASE_URL is not set. Production needs a Postgres database.");
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.PGLITE_DIR ?? ".data/pg";
  if (!dir.startsWith("memory:")) (await import("node:fs")).mkdirSync(dir, { recursive: true });
  const lite = new PGlite(dir, { parsers: { 1082: (v: string) => v } });
  await lite.exec(SCHEMA);
  return { query: (t, p) => lite.query<Row>(t, p as any[]) };
}

// Kept on globalThis so dev reloads and separately bundled routes share one connection.
const g = globalThis as unknown as { __db?: Promise<Db> };
function db() {
  return (g.__db ??= open().catch((e) => { g.__db = undefined; throw e; }));
}

export async function q<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await (await db()).query(text, params)).rows as T[];
}
export async function one<T = Row>(text: string, params: unknown[] = []): Promise<T | undefined> {
  return (await q<T>(text, params))[0];
}
