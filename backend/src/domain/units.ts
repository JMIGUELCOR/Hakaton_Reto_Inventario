import type Database from "better-sqlite3";
import type { UnidadPorProductoRow } from "./types.js";

/** Todas las unidades permitidas para un producto (para mostrar los íconos del Paso 4 — FR-006). */
export function getUnidadesPermitidas(db: Database.Database, productoId: number): UnidadPorProductoRow[] {
  return db
    .prepare("SELECT * FROM unidad_por_producto WHERE producto_id = ?")
    .all(productoId) as UnidadPorProductoRow[];
}

/**
 * Función de IA #2 (constitución, Principio V): validar unidades permitidas
 * por producto. Devuelve la fila de conversión si la unidad es válida para
 * ese producto, o `null` si no lo es (FR-006/FR-007).
 */
export function getUnidadValida(
  db: Database.Database,
  productoId: number,
  unidad: string,
): UnidadPorProductoRow | null {
  const row = db
    .prepare("SELECT * FROM unidad_por_producto WHERE producto_id = ? AND unidad = ?")
    .get(productoId, unidad) as UnidadPorProductoRow | undefined;
  return row ?? null;
}
