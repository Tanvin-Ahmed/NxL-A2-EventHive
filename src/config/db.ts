import { Pool, type PoolClient } from "pg";
import { envConfig } from "./env";

export type Db = Pool | PoolClient;

function sslOption(connectionString: string): { rejectUnauthorized: false } | undefined {
  try {
    const url = new URL(connectionString);
    const sslmode = url.searchParams.get("sslmode");
    if (sslmode === "disable") {
      return undefined;
    }
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
      return undefined;
    }
    return { rejectUnauthorized: false };
  } catch {
    return undefined;
  }
}

export const pool = new Pool({
  connectionString: envConfig.databaseUrl,
  ssl: sslOption(envConfig.databaseUrl),
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

pool.on("error", (error) => {
  console.error("Unexpected database client error", error);
});

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Failed to roll back transaction", rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }
}
