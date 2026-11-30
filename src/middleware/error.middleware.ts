import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";
import { Messages } from "../utils/messages";
import { pgErrorCode } from "../utils/pgError";

function isJsonParseError(error: unknown): boolean {
  return (
    error instanceof SyntaxError &&
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    (error as { status?: unknown }).status === 400 &&
    "type" in error &&
    (error as { type?: unknown }).type === "entity.parse.failed"
  );
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
    return;
  }

  if (isJsonParseError(err)) {
    res.status(400).json({
      success: false,
      message: "Invalid JSON body",
    });
    return;
  }

  const code = pgErrorCode(err);
  if (code === "23505") {
    res.status(409).json({
      success: false,
      message: Messages.emailTaken,
    });
    return;
  }

  if (code === "23503") {
    res.status(400).json({
      success: false,
      message: "Related resource does not exist",
    });
    return;
  }

  if (code === "23514" || code === "22003" || code === "22P02") {
    res.status(400).json({
      success: false,
      message: Messages.invalidData,
    });
    return;
  }

  console.error(err);
  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}
