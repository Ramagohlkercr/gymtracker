import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth.js";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role?: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: SessionUser;
    }
  }
}

/** Carga la sesión (si existe) en req.user. No bloquea la petición. */
export async function attachSession(req: Request, _res: Response, next: NextFunction) {
  try {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (session) req.user = session.user as SessionUser;
  } catch (err) {
    console.error("Error al verificar sesión:", err);
  }
  next();
}

/** 401 si no hay sesión. */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ message: "Debés iniciar sesión" });
  next();
}

/** 401 si no hay sesión, 403 si el rol no es admin. */
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ message: "Debés iniciar sesión" });
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "No tenés permisos para esta operación" });
  }
  next();
}
