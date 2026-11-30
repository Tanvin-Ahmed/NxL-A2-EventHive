import type { Request } from "express";

export function readSearch(req: Request): string | undefined {
  const raw = req.query.search;
  if (typeof raw !== "string") {
    return undefined;
  }

  const trimmed = raw.trim();
  return trimmed === "" ? undefined : trimmed;
}
