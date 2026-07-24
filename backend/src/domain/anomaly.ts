import type Database from "better-sqlite3";
import type { HistoricoExistenciasRow } from "./types.js";

export interface AnomalyCheck {
  /** false si no hay histórico suficiente (FR-011): la función queda inactiva para ese producto. */
  activa: boolean;
  esAnomalia: boolean;
  valorHabitual?: number;
}

/**
 * Función de IA #3 (constitución, Principio V): detectar anomalías contra el
 * histórico. Compara `valorActual` contra el `valor_habitual` guardado y
 * marca anomalía si la diferencia relativa supera `threshold` (spec 001,
 * Assumptions: ±50% o cambio de orden de magnitud — un solo umbral relativo
 * cubre ambos casos, ya que un cambio de orden de magnitud siempre excede
 * ampliamente ±50%).
 *
 * Solo se activa cuando `historico.muestras >= minMuestras` (equivalente a
 * los "6 meses de histórico" de FR-011); antes de eso, queda inactiva SOLO
 * para ese producto/bodega, no para todo el sistema.
 */
export function checkAnomalia(
  db: Database.Database,
  productoId: number,
  valorActual: number,
  threshold: number,
  minMuestras: number,
): AnomalyCheck {
  const historico = db
    .prepare("SELECT * FROM historico_existencias WHERE producto_id = ?")
    .get(productoId) as HistoricoExistenciasRow | undefined;

  if (!historico || historico.muestras < minMuestras) {
    return { activa: false, esAnomalia: false };
  }

  const valorHabitual = historico.valor_habitual;
  const diferenciaRelativa = Math.abs(valorActual - valorHabitual) / valorHabitual;

  return {
    activa: true,
    esAnomalia: diferenciaRelativa > threshold,
    valorHabitual,
  };
}
