import type Database from "better-sqlite3";
import type { RegistroConteoRow } from "./types.js";

/**
 * Función de IA #4 (constitución, Principio V): prevenir duplicados. Busca
 * si el producto ya fue registrado en la sesión de conteo activa —
 * independientemente de la unidad usada, por eso el matching es solo por
 * (sesion_id, producto_id), no por unidad (FR-012).
 */
export function findRegistroExistente(
  db: Database.Database,
  sesionId: number,
  productoId: number,
): RegistroConteoRow | null {
  const row = db
    .prepare("SELECT * FROM registro_conteo WHERE sesion_id = ? AND producto_id = ?")
    .get(sesionId, productoId) as RegistroConteoRow | undefined;
  return row ?? null;
}

/**
 * Reemplaza el registro existente por los nuevos valores (unidad base como
 * unidad canónica, spec 001 FR-012).
 */
export function reemplazarRegistro(
  db: Database.Database,
  registroId: number,
  params: { cantidadBase: number; unidadBase: string; operarioId: number; vozValor: number | null; vozCoincidio: number | null },
) {
  db.prepare(
    `UPDATE registro_conteo
     SET cantidad = @cantidadBase, unidad = @unidadBase, cantidad_base = @cantidadBase,
         operario_id = @operarioId, voz_valor = @vozValor, voz_coincidio = @vozCoincidio,
         creado_en = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = @registroId`,
  ).run({ registroId, ...params });
}

/**
 * Suma la nueva cantidad (ya en unidad base) al registro existente, y deja
 * la unidad mostrada como la unidad base del catálogo — así se soporta
 * también capturar cantidades compuestas (p. ej. "1 Caja" + "3 Unidad") sin
 * una pantalla de cantidad compuesta separada (spec 001, Clarifications).
 */
export function sumarARegistro(
  db: Database.Database,
  registro: RegistroConteoRow,
  nuevaCantidadBase: number,
  unidadBase: string,
  operarioId: number,
  vozValor: number | null,
  vozCoincidio: number | null,
) {
  const total = registro.cantidad_base + nuevaCantidadBase;
  db.prepare(
    `UPDATE registro_conteo
     SET cantidad = @total, unidad = @unidadBase, cantidad_base = @total,
         operario_id = @operarioId, voz_valor = @vozValor, voz_coincidio = @vozCoincidio,
         creado_en = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = @registroId`,
  ).run({
    registroId: registro.id,
    total,
    unidadBase,
    operarioId,
    vozValor,
    vozCoincidio,
  });
  return total;
}
