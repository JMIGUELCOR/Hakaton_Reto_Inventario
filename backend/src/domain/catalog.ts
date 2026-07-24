import type Database from "better-sqlite3";
import { ApiError } from "../api/errors.js";
import type { ProductoRow } from "./types.js";

/**
 * Función de IA #1 (constitución, Principio V): validar catálogo.
 * Confirma que el producto seleccionado existe en el catálogo de esa bodega.
 * Lanza ApiError si no existe (identidad = ID cuando existe, nombre
 * normalizado como respaldo — spec 001, Clarifications).
 */
export function getProductoEnBodega(
  db: Database.Database,
  bodegaId: number,
  productoId: number,
): ProductoRow {
  const producto = db
    .prepare("SELECT * FROM producto WHERE id = ? AND bodega_id = ?")
    .get(productoId, bodegaId) as ProductoRow | undefined;

  if (!producto) {
    throw new ApiError(404, "PRODUCTO_NO_ENCONTRADO", "El producto no existe en el catálogo de esta bodega.");
  }
  return producto;
}

/**
 * Resuelve un producto por código de barras escaneado (FR-004a). Devuelve
 * null si no hay coincidencia — el llamador decide el fallback a navegación
 * visual (FR-004b), este módulo no lanza error.
 */
export function buscarProductoPorCodigoBarras(
  db: Database.Database,
  bodegaId: number,
  codigo: string,
): ProductoRow | null {
  const producto = db
    .prepare("SELECT * FROM producto WHERE bodega_id = ? AND codigo_barras = ?")
    .get(bodegaId, codigo) as ProductoRow | undefined;
  return producto ?? null;
}
