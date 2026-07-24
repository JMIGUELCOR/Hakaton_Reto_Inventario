const UNIDAD_DISPLAY: Record<string, { singular: string; plural: string }> = {
  Kilogram: { singular: "kilogramo", plural: "kilogramos" },
  Liter: { singular: "litro", plural: "litros" },
  Portion: { singular: "porción", plural: "porciones" },
  Unidad: { singular: "unidad", plural: "unidades" },
  Caja: { singular: "caja", plural: "cajas" },
  Bolsa: { singular: "bolsa", plural: "bolsas" },
  Botella: { singular: "botella", plural: "botellas" },
};

function formatCantidad(cantidad: number): string {
  return Number.isInteger(cantidad) ? String(cantidad) : cantidad.toFixed(2).replace(/\.?0+$/, "");
}

function unidadTexto(unidad: string, cantidad: number): string {
  const display = UNIDAD_DISPLAY[unidad] ?? { singular: unidad, plural: unidad };
  return cantidad === 1 ? display.singular : display.plural;
}

/**
 * Resumen en lenguaje natural del registro (FR-008), por plantilla
 * determinística (spec 001, research.md #6): sin LLM en el camino crítico.
 */
export function buildResumen(params: { cantidad: number; unidad: string; producto: string }): string {
  const { cantidad, unidad, producto } = params;
  return `Vas a registrar ${formatCantidad(cantidad)} ${unidadTexto(unidad, cantidad)} de ${producto}`;
}
