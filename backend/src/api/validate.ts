import { ApiError } from "./errors.js";

const RESOLUCIONES_VALIDAS = ["reemplazar", "sumar"] as const;
export type Resolucion = (typeof RESOLUCIONES_VALIDAS)[number];

/**
 * Valida un id de recurso (bodega/producto) recibido por parámetro o cuerpo.
 * Toda ruta que reciba un id debe pasar por aquí: `Number(req.params.id)` sin
 * validar produce NaN, que se propaga a las consultas y devuelve resultados
 * vacíos en vez de un 400 claro.
 */
export function parseId(value: unknown, campo: string): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(n) || n <= 0) {
    throw new ApiError(400, "ID_INVALIDO", `El ${campo} no es válido.`);
  }
  return n;
}

/**
 * Valida la cantidad recibida: debe ser un número finito y no negativo. El
 * cero se permite (representa "sin existencias", spec 001 edge case). Rechaza
 * NaN, Infinity, strings no numéricos y negativos con 400 en vez de dejar que
 * se persistan datos inválidos o revienten con 500.
 */
export function parseCantidad(value: unknown): number {
  // Rechaza ausencia/vacío explícitamente: null, undefined y "" darían
  // Number(...) = 0 y pasarían como un 0 silencioso, ocultando un bug del
  // cliente. La cantidad debe venir siempre como número o string numérico.
  if (value === null || value === undefined || value === "") {
    throw new ApiError(400, "CANTIDAD_INVALIDA", "La cantidad es obligatoria.");
  }
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n < 0) {
    throw new ApiError(400, "CANTIDAD_INVALIDA", "La cantidad debe ser un número mayor o igual a cero.");
  }
  return n;
}

/** Valida la resolución de duplicado: solo null/undefined o el enum permitido (FR-012). */
export function parseResolucion(value: unknown): Resolucion | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" && (RESOLUCIONES_VALIDAS as readonly string[]).includes(value)) {
    return value as Resolucion;
  }
  throw new ApiError(400, "RESOLUCION_INVALIDA", 'La resolución debe ser "reemplazar" o "sumar".');
}

/**
 * Normaliza un parámetro de query que debe ser un string escalar. Express
 * puede entregar arrays u objetos si el cliente repite el parámetro
 * (`?formato=csv&formato=json`), así que se rechaza cualquier forma que no sea
 * string para evitar confusión de tipos (HTTP Parameter Pollution).
 */
export function queryString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}
