import { beforeEach, describe, expect, it } from "vitest";
import type Database from "better-sqlite3";
import { getUnidadValida, getUnidadesPermitidas } from "../../src/domain/units.js";
import { createTestDb, seedHarinaFixture, type Fixture } from "./testDb.js";

describe("units", () => {
  let db: Database.Database;
  let fx: Fixture;

  beforeEach(() => {
    db = createTestDb();
    fx = seedHarinaFixture(db); // Harina: unidades permitidas = Kilogram, Bolsa
  });

  it("lista solo las unidades permitidas para el producto (FR-006)", () => {
    const unidades = getUnidadesPermitidas(db, fx.productoId).map((u) => u.unidad);
    expect(unidades.sort()).toEqual(["Bolsa", "Kilogram"]);
  });

  it("acepta una unidad válida para el producto", () => {
    const u = getUnidadValida(db, fx.productoId, "Kilogram");
    expect(u).not.toBeNull();
    expect(u?.factor_a_base).toBe(1);
  });

  it("rechaza una unidad no válida para el producto (FR-007)", () => {
    const u = getUnidadValida(db, fx.productoId, "Botella");
    expect(u).toBeNull();
  });

  it("un producto sin ninguna unidad registrada devuelve lista vacía (edge case de catálogo incompleto)", () => {
    const productoId = Number(
      db
        .prepare(
          `INSERT INTO producto (bodega_id, nr_articulo, nombre, nombre_original, codigo_barras, identidad, frecuencia, unidad_base)
           VALUES (?, NULL, 'SIN UNIDADES', 'Sin Unidades', NULL, 'NOMBRE:SIN UNIDADES', 0, 'Unidad')`,
        )
        .run(fx.bodegaId).lastInsertRowid,
    );
    expect(getUnidadesPermitidas(db, productoId)).toEqual([]);
    expect(getUnidadValida(db, productoId, "Unidad")).toBeNull();
  });
});
