import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { errorBody } from "./errors.js";

export interface AuthPayload {
  operarioId: number;
  nombre: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      operario?: AuthPayload;
    }
  }
}

export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: "12h" });
}

export function verifyToken(token: string): AuthPayload {
  return jwt.verify(token, config.jwtSecret) as AuthPayload;
}

/**
 * Exige una sesión de operario identificada (FR-018): ninguna pantalla del
 * flujo de conteo es accesible sin PIN válido.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : null;

  if (!token) {
    return res.status(401).json(errorBody("NO_AUTENTICADO", "Se requiere iniciar sesión."));
  }

  try {
    req.operario = verifyToken(token);
    next();
  } catch {
    return res.status(401).json(errorBody("TOKEN_INVALIDO", "La sesión expiró o no es válida."));
  }
}
