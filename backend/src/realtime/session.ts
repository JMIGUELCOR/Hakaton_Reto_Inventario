import type { Server as HttpServer } from "node:http";
import { Server, type Socket } from "socket.io";
import { config } from "../config.js";
import { verifyToken } from "../api/_auth-middleware.js";
import { getDb } from "../db/index.js";

export interface RegistroBroadcast {
  sesionId: number;
  registroId: number;
  productoId: number;
  identidad: string;
  cantidadBase: number;
  unidad: string;
  operario: string;
  creadoEn: string;
  resolucion?: "reemplazar" | "sumar";
}

let io: Server | null = null;

function roomFor(bodegaId: number) {
  return `session:${bodegaId}`;
}

interface SesionJoinAck {
  sesionId: number | null;
  registros: RegistroBroadcast[];
}

function estadoActualDeSesion(bodegaId: number): SesionJoinAck {
  const db = getDb();
  const sesion = db
    .prepare("SELECT id FROM sesion_conteo WHERE bodega_id = ? AND estado = 'activa'")
    .get(bodegaId) as { id: number } | undefined;

  if (!sesion) return { sesionId: null, registros: [] };

  const registros = db
    .prepare(
      `SELECT r.id AS registroId, r.sesion_id AS sesionId, r.producto_id AS productoId,
              p.identidad AS identidad, r.cantidad_base AS cantidadBase, r.unidad AS unidad,
              o.nombre AS operario, r.creado_en AS creadoEn
       FROM registro_conteo r
       JOIN producto p ON p.id = r.producto_id
       JOIN operario o ON o.id = r.operario_id
       WHERE r.sesion_id = ?
       ORDER BY r.creado_en`,
    )
    .all(sesion.id) as RegistroBroadcast[];

  return { sesionId: sesion.id, registros };
}

/**
 * Sincronización de sesión de conteo en tiempo (cuasi) real entre tablets
 * que cuentan la misma bodega (spec 001, FR-016/FR-017 y
 * contracts/realtime-events.md).
 */
export function initRealtime(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: { origin: config.corsOrigin },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return next(new Error("NO_AUTENTICADO"));
    try {
      verifyToken(token);
      next();
    } catch {
      next(new Error("TOKEN_INVALIDO"));
    }
  });

  io.on("connection", (socket: Socket) => {
    socket.on(
      "session:join",
      (payload: { bodegaId: number }, ack?: (data: SesionJoinAck) => void) => {
        socket.join(roomFor(payload.bodegaId));
        ack?.(estadoActualDeSesion(payload.bodegaId));
      },
    );

    socket.on("session:leave", (payload: { bodegaId: number }) => {
      socket.leave(roomFor(payload.bodegaId));
    });
  });

  return io;
}

export function broadcastRegistroNuevo(bodegaId: number, data: RegistroBroadcast) {
  io?.to(roomFor(bodegaId)).emit("registro:nuevo", data);
}

export function broadcastRegistroActualizado(bodegaId: number, data: RegistroBroadcast) {
  io?.to(roomFor(bodegaId)).emit("registro:actualizado", data);
}
