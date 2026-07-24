import type {
  Bodega,
  ConfirmarResponse,
  Operario,
  ProductosPage,
  UnidadPermitida,
  ValidarResponse,
} from "./types";
import { ApiClientError } from "./types";

let token: string | null = null;

export function setToken(t: string | null) {
  token = t;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, { ...options, headers });
  const body = await res.json().catch(() => null);

  if (!res.ok) {
    const err = body?.error ?? { code: "ERROR_DESCONOCIDO", message: "Error de red" };
    throw new ApiClientError(res.status, err.code, err.message);
  }
  return body as T;
}

export const api = {
  login: (pin: string) =>
    request<{ token: string; operario: Operario }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ pin }),
    }),

  bodegas: () => request<Bodega[]>("/bodegas"),

  productos: (bodegaId: number, cursor?: number) =>
    request<ProductosPage>(
      `/bodegas/${bodegaId}/productos${cursor ? `?cursor=${cursor}` : ""}`,
    ),

  productoPorCodigo: (bodegaId: number, codigo: string) =>
    request<{ id: number; nombre: string; unidadBase: string }>(
      `/bodegas/${bodegaId}/productos/por-codigo/${encodeURIComponent(codigo)}`,
    ),

  unidadesDeProducto: (productoId: number) =>
    request<UnidadPermitida[]>(`/productos/${productoId}/unidades`),

  validar: (
    bodegaId: number,
    payload: { productoId: number; cantidad: number; unidad: string; vozTranscript?: string },
  ) =>
    request<ValidarResponse>(`/sesiones/${bodegaId}/validar`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  confirmar: (
    bodegaId: number,
    payload: {
      productoId: number;
      cantidad: number;
      unidad: string;
      resolucion?: "reemplazar" | "sumar" | null;
      vozValor?: number;
      vozCoincidio?: boolean;
    },
  ) =>
    request<ConfirmarResponse>(`/sesiones/${bodegaId}/confirmar`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  cerrarSesion: (bodegaId: number) =>
    request<{ cerradas: number }>(`/sesiones/${bodegaId}/cerrar`, { method: "POST" }),

  exportUrl: (bodegaId: number, formato: "csv" | "json" = "csv") =>
    `/api/bodegas/${bodegaId}/export?formato=${formato}`,
};
