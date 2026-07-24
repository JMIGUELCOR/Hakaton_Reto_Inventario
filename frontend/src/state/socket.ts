import { io, type Socket } from "socket.io-client";

export interface RegistroEvent {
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

let socket: Socket | null = null;

/**
 * Conecta el socket de sesión de conteo (FR-016/FR-017). Se reutiliza la
 * misma conexión durante toda la app; se re-crea si cambia el token.
 */
export function connectSocket(token: string): Socket {
  if (socket) socket.disconnect();
  socket = io({ auth: { token } });
  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export interface SesionJoinAck {
  sesionId: number | null;
  registros: RegistroEvent[];
}

/** Se une a la room de la bodega y devuelve el estado actual de la sesión (FR-016). */
export function joinBodegaRoom(bodegaId: number): Promise<SesionJoinAck> {
  return new Promise((resolve) => {
    if (!socket) return resolve({ sesionId: null, registros: [] });
    socket.emit("session:join", { bodegaId }, (ack: SesionJoinAck) =>
      resolve(ack ?? { sesionId: null, registros: [] }),
    );
  });
}

export function leaveBodegaRoom(bodegaId: number) {
  socket?.emit("session:leave", { bodegaId });
}

export function onRegistroNuevo(cb: (data: RegistroEvent) => void) {
  socket?.on("registro:nuevo", cb);
  return () => socket?.off("registro:nuevo", cb);
}

export function onRegistroActualizado(cb: (data: RegistroEvent) => void) {
  socket?.on("registro:actualizado", cb);
  return () => socket?.off("registro:actualizado", cb);
}
