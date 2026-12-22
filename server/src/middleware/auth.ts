import type { NextFunction, Request, Response } from "express";
import { verifyToken, type AuthTokenPayload } from "../lib/auth.js";
import { prisma } from "../lib/prisma.js";

declare global {
  namespace Express {
    interface Request {
      auth?: AuthTokenPayload;
    }
  }
}

/**
 * Verifies the JWT and then confirms the account still exists and is active.
 * Roles are read from the database, so a stale token cannot keep elevated
 * permissions after an account is disabled or demoted.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  try {
    const payload = verifyToken(token);

    if (payload.kind === "user") {
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, email: true, name: true, role: true, active: true },
      });
      if (!user || !user.active) return res.status(401).json({ error: "Unauthorized" });
      req.auth = {
        sub: user.id,
        kind: "user",
        role: user.role,
        email: user.email,
        name: user.name,
      };
    } else {
      const patient = await prisma.patient.findUnique({
        where: { id: payload.sub },
        select: { id: true, email: true, name: true },
      });
      if (!patient) return res.status(401).json({ error: "Unauthorized" });
      req.auth = {
        sub: patient.id,
        kind: "patient",
        email: patient.email ?? undefined,
        name: patient.name,
      };
    }

    return next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
}

export function requireRole(
  ...roles: Array<"ADMIN" | "MANAGER" | "RECEPTIONIST" | "TECHNICIAN" | "REVIEWER">
) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.auth || req.auth.kind !== "user" || !req.auth.role) {
      return res.status(403).json({ error: "Forbidden" });
    }
    if (!roles.includes(req.auth.role)) return res.status(403).json({ error: "Forbidden" });
    next();
  };
}

export function requirePatient(req: Request, res: Response, next: NextFunction) {
  if (!req.auth || req.auth.kind !== "patient") {
    return res.status(403).json({ error: "Patient access required" });
  }
  next();
}
