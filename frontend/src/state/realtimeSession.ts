import { useEffect } from "react";
import { connectSocket, joinBodegaRoom, leaveBodegaRoom, onRegistroActualizado, onRegistroNuevo } from "./socket";
import { useSession } from "./session";

/**
 * Conecta el socket tras el login y mantiene al dispositivo unido a la room
 * de la bodega activa (FR-016/FR-017). Al unirse, carga los productos ya
 * contados por otras tablets (para que una tablet que llega tarde los vea), y
 * mantiene esa lista al día con los eventos en vivo. La detección de
 * duplicados en sí ya la garantiza el backend en cada /validar y /confirmar.
 */
export function useRealtimeSession(onOtroOperarioRegistro?: (mensaje: string) => void) {
  const { state, dispatch } = useSession();

  useEffect(() => {
    if (state.token) connectSocket(state.token);
  }, [state.token]);

  useEffect(() => {
    if (!state.bodega || !state.token) return;
    const bodegaId = state.bodega.id;

    // Estado inicial de la sesión compartida al entrar a la bodega (FR-016).
    joinBodegaRoom(bodegaId).then((ack) => {
      dispatch({ type: "SET_CONTADOS", ids: ack.registros.map((r) => r.productoId) });
    });

    const offNuevo = onRegistroNuevo((data) => {
      dispatch({ type: "ADD_CONTADO", id: data.productoId });
      if (data.operario !== state.operario?.nombre) {
        onOtroOperarioRegistro?.(`${data.operario} registró un producto en esta bodega.`);
      }
    });
    const offActualizado = onRegistroActualizado((data) => {
      dispatch({ type: "ADD_CONTADO", id: data.productoId });
      if (data.operario !== state.operario?.nombre) {
        onOtroOperarioRegistro?.(`${data.operario} actualizó un registro (${data.resolucion ?? "duplicado"}).`);
      }
    });

    return () => {
      offNuevo?.();
      offActualizado?.();
      leaveBodegaRoom(bodegaId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.bodega, state.token]);
}
