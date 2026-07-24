/**
 * Normaliza el nombre de un producto/bodega para usarlo como identidad de
 * respaldo cuando no hay ID (spec 001, Clarifications: "nombre normalizado
 * como respaldo"). Quita espacios/caracteres invisibles al inicio y fin
 * (p. ej. \xa0), colapsa espacios internos, y sube a mayúsculas para que el
 * matching sea insensible a mayúsculas/minúsculas.
 */
export function normalizeName(raw: string): string {
  return raw
    .replace(/[ ​﻿]/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase();
}

/**
 * Identidad única de un producto dentro de una bodega: el ID (Nr.Artículo)
 * cuando existe; si no, el nombre normalizado como respaldo.
 * (spec 001, Clarifications + Key Entities > Producto)
 */
export function computeIdentity(nrArticulo: string | null | undefined, nombreNormalizado: string): string {
  const id = (nrArticulo ?? "").toString().trim();
  return id.length > 0 ? `ID:${id}` : `NOMBRE:${nombreNormalizado}`;
}
