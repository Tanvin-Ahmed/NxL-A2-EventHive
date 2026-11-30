import fs from "fs";
import path from "path";
import { pool } from "../config/db";

function resolveSchemaPath(): string {
  const candidates = [
    path.join(process.cwd(), "src", "database", "schema.sql"),
    path.join(process.cwd(), "database", "schema.sql"),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error("Database schema.sql was not found");
}

export async function initDatabase(): Promise<void> {
  const sql = fs.readFileSync(resolveSchemaPath(), "utf8");
  await pool.query(sql);
}
