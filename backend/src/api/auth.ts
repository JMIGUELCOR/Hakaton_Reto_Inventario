import { Router } from "express";
import { createHash } from "node:crypto";
import { getDb } from "../db/index.js";
import type { OperarioRow } from "../domain/types.js";
import { signToken } from "./_auth-middleware.js";
import { asyncHandler, errorBody } from "./errors.js";

export const authRouter = Router();

function hashPin(pin: string): string {
  return createHash("sha256").update(pin).digest("hex");
}

// Rate limiting en memoria contra fuerza bruta de PIN. El espacio de PINs es
// pequeño (10^4), así que sin esto un script probaría todos en segundos y
// rompería la protección anti-suplantación (FR-018/SC-009). No sustituye a un
// bloqueo por cuenta (fuera de alcance del MVP), pero eleva mucho el costo.
const MAX_INTENTOS = 5;
const VENTANA_MS = 60_000; // 5 intentos fallidos por minuto por IP
const BLOQUEO_MS = 60_000; // luego, 1 minuto de bloqueo
const DELAY_FALLO_MS = 250; // ralentiza cada intento fallido

interface IntentoInfo {
  fallos: number;
  primerFalloEn: number;
  bloqueadoHasta: number;
}
const intentosPorIp = new Map<string, IntentoInfo>();

function ahora(): number {
  return Date.now();
}

/** Devuelve ms restantes de bloqueo, o 0 si no está bloqueada. */
function bloqueoRestante(ip: string): number {
  const info = intentosPorIp.get(ip);
  if (!info) return 0;
  const restante = info.bloqueadoHasta - ahora();
  return restante > 0 ? restante : 0;
}

function registrarFallo(ip: string): void {
  const t = ahora();
  const info = intentosPorIp.get(ip);
  if (!info || t - info.primerFalloEn > VENTANA_MS) {
    intentosPorIp.set(ip, { fallos: 1, primerFalloEn: t, bloqueadoHasta: 0 });
    return;
  }
  info.fallos += 1;
  if (info.fallos >= MAX_INTENTOS) {
    info.bloqueadoHasta = t + BLOQUEO_MS;
  }
}

function limpiarIntentos(ip: string): void {
  intentosPorIp.delete(ip);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Login por PIN (FR-018/FR-019, US1 escenario 1). Mensaje genérico si el PIN
 * no coincide con ningún operario, sin revelar cuál parte falló. Protegido
 * con rate limiting por IP contra fuerza bruta.
 */
authRouter.post(
  "/login",
  asyncHandler(async (req, res) => {
    const ip = req.ip ?? "desconocida";

    const restante = bloqueoRestante(ip);
    if (restante > 0) {
      res.setHeader("Retry-After", Math.ceil(restante / 1000));
      return res
        .status(429)
        .json(errorBody("DEMASIADOS_INTENTOS", "Demasiados intentos. Espera un momento e inténtalo de nuevo."));
    }

    const pin = typeof req.body?.pin === "string" ? req.body.pin.trim() : "";
    if (!pin) {
      return res.status(400).json(errorBody("PIN_REQUERIDO", "Ingresa tu PIN."));
    }

    const db = getDb();
    const operario = db
      .prepare("SELECT id, nombre FROM operario WHERE pin_hash = ?")
      .get(hashPin(pin)) as Pick<OperarioRow, "id" | "nombre"> | undefined;

    if (!operario) {
      registrarFallo(ip);
      await sleep(DELAY_FALLO_MS);
      return res.status(401).json(errorBody("PIN_INVALIDO", "PIN incorrecto."));
    }

    limpiarIntentos(ip);
    const token = signToken({ operarioId: operario.id, nombre: operario.nombre });
    return res.json({ token, operario: { id: operario.id, nombre: operario.nombre } });
  }),
);
