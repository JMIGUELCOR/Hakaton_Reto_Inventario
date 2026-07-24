/**
 * Convierte una cantidad capturada en una unidad específica a la unidad base
 * del producto, usando el factor de conversión de esa unidad (data-model.md
 * > unidad_por_producto.factor_a_base). Es lo que permite sumar duplicados
 * expresados en unidades distintas (p. ej. "1 Caja" + "3 Unidad" — FR-012).
 */
export function toUnidadBase(cantidad: number, factorABase: number): number {
  return cantidad * factorABase;
}
