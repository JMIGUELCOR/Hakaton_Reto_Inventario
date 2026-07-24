import type { Dispatch } from "react";
import { ApiClientError } from "../api/types";
import { setToken } from "../api/client";
import type { SessionAction } from "./session";

/**
 * Manejo uniforme de errores de API en las pantallas. Si la sesión expiró o
 * el token no es válido (401), cierra sesión y vuelve al login en vez de
 * dejar la pantalla colgada. Cualquier otro error se muestra al operario con
 * un mensaje legible.
 */
export function handleApiError(
  e: unknown,
  dispatch: Dispatch<SessionAction>,
  setError: (msg: string) => void,
): void {
  if (e instanceof ApiClientError && e.status === 401) {
    setToken(null);
    dispatch({ type: "LOGOUT" });
    return;
  }
  const msg =
    e instanceof ApiClientError ? e.message : "No se pudo conectar. Revisa la conexión e inténtalo de nuevo.";
  setError(msg);
}
