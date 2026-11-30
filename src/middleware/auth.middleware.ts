import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { envConfig } from "../config/env";
import type { UserRole } from "../modules/auth/auth.interface";
import { AppError } from "../utils/AppError";
import { Messages } from "../utils/messages";

interface TokenPayload {
  id: number;
  role: UserRole;
}

function extractToken(header: string | undefined): string | null {
  if (!header || header.trim() === "") {
    return null;
  }

  const value = header.trim();
  if (/^bearer\s+/i.test(value)) {
    const token = value.replace(/^bearer\s+/i, "").trim();
    return token === "" ? null : token;
  }

  return value;
}

function isTokenPayload(value: unknown): value is TokenPayload {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const payload = value as { id?: unknown; role?: unknown };
  return (
    typeof payload.id === "number" &&
    Number.isInteger(payload.id) &&
    payload.id > 0 &&
    (payload.role === "attendee" || payload.role === "organizer")
  );
}

export function auth(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const token = extractToken(req.headers.authorization);
    if (!token) {
      next(new AppError(Messages.unauthorized, 401));
      return;
    }

    try {
      const decoded = jwt.verify(token, envConfig.jwtSecret);
      if (!isTokenPayload(decoded)) {
        next(new AppError(Messages.unauthorized, 401));
        return;
      }

      if (roles.length > 0 && !roles.includes(decoded.role)) {
        next(new AppError("Forbidden", 403));
        return;
      }

      req.user = { id: decoded.id, role: decoded.role };
      next();
    } catch {
      next(new AppError(Messages.unauthorized, 401));
    }
  };
}
