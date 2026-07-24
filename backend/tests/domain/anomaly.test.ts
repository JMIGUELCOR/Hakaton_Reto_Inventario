import { beforeEach, describe, expect, it } from "vitest";
import type Database from "better-sqlite3";
import { checkAnomalia } from "../../src/domain/anomaly.js";
import { createTestDb, seedHarinaFixture, type Fixture } from "./testDb.js";

const THRESHOLD = 0.5;
const MIN_MUESTRAS = 6;

describe("anomaly", () => {
  let db: Database.Database;
  let fx: Fixture;

  beforeEach(() => {
    db = createTestDb();
    fx = seedHarinaFixture(db); // valor_habitual = 9, muestras = 6
  });

  it("no alerta cuando la cantidad está dentro del rango habitual", () => {
    const result = checkAnomalia(db, fx.productoId, 9, THRESHOLD, MIN_MUESTRAS);
    expect(result.activa).toBe(true);
    expect(result.esAnomalia).toBe(false);
  });

  it("alerta cuando la cantidad se desvía fuertemente (9 → 90, el ejemplo del reto)", () => {
    const result = checkAnomalia(db, fx.productoId, 90, THRESHOLD, MIN_MUESTRAS);
    expect(result.activa).toBe(true);
    expect(result.esAnomalia).toBe(true);
    expect(result.valorHabitual).toBe(9);
  });

  it("no alerta con una variación pequeña dentro del umbral (9 → 12, +33%)", () => {
    const result = checkAnomalia(db, fx.productoId, 12, THRESHOLD, MIN_MUESTRAS);
    expect(result.esAnomalia).toBe(false);
  });

  it("queda inactiva (no bloquea ni alerta) si el producto no tiene histórico suficiente", () => {
    const productoId = Number(
      db
        .prepare(
          `INSERT INTO producto (bodega_id, nr_articulo, nombre, nombre_original, codigo_barras, identidad, frecuencia, unidad_base)
           VALUES (?, '9999', 'SIN HISTORICO', 'Sin Historico', '9999', 'ID:9999', 0, 'Kilogram')`,
        )
        .run(fx.bodegaId).lastInsertRowid,
    );
    db.prepare(
      "INSERT INTO historico_existencias (producto_id, valor_habitual, muestras, origen) VALUES (?, 9, 2, 'seed-xlsx')",
    ).run(productoId); // solo 2 muestras, insuficiente

    const result = checkAnomalia(db, productoId, 900, THRESHOLD, MIN_MUESTRAS);
    expect(result.activa).toBe(false);
    expect(result.esAnomalia).toBe(false);
  });

  it("queda inactiva si el producto no tiene ningún registro de histórico", () => {
    const productoId = Number(
      db
        .prepare(
          `INSERT INTO producto (bodega_id, nr_articulo, nombre, nombre_original, codigo_barras, identidad, frecuencia, unidad_base)
           VALUES (?, '8888', 'PRODUCTO NUEVO', 'Producto Nuevo', '8888', 'ID:8888', 0, 'Kilogram')`,
        )
        .run(fx.bodegaId).lastInsertRowid,
    );
    const result = checkAnomalia(db, productoId, 1000, THRESHOLD, MIN_MUESTRAS);
    expect(result.activa).toBe(false);
  });

  it("se activa exactamente al alcanzar el mínimo de muestras (6)", () => {
    const productoId = Number(
      db
        .prepare(
          `INSERT INTO producto (bodega_id, nr_articulo, nombre, nombre_original, codigo_barras, identidad, frecuencia, unidad_base)
           VALUES (?, '7777', 'JUSTO EN EL MINIMO', 'Justo en el Minimo', '7777', 'ID:7777', 0, 'Kilogram')`,
        )
        .run(fx.bodegaId).lastInsertRowid,
    );
    db.prepare(
      "INSERT INTO historico_existencias (producto_id, valor_habitual, muestras, origen) VALUES (?, 20, 6, 'seed-xlsx')",
    ).run(productoId);

    const result = checkAnomalia(db, productoId, 200, THRESHOLD, MIN_MUESTRAS);
    expect(result.activa).toBe(true);
    expect(result.esAnomalia).toBe(true);
  });
});
