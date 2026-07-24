import { beforeEach, describe, expect, it } from "vitest";
import type Database from "better-sqlite3";
import { buscarProductoPorCodigoBarras, getProductoEnBodega } from "../../src/domain/catalog.js";
import { ApiError } from "../../src/api/errors.js";
import { createTestDb, seedHarinaFixture, type Fixture } from "./testDb.js";

describe("catalog", () => {
  let db: Database.Database;
  let fx: Fixture;

  beforeEach(() => {
    db = createTestDb();
    fx = seedHarinaFixture(db);
  });

  it("encuentra un producto existente en la bodega correcta", () => {
    const producto = getProductoEnBodega(db, fx.bodegaId, fx.productoId);
    expect(producto.nombre).toBe("HARINA HAZ DE OROS 5KG");
  });

  it("lanza ApiError si el producto no existe", () => {
    expect(() => getProductoEnBodega(db, fx.bodegaId, 9999)).toThrow(ApiError);
  });

  it("lanza ApiError si el producto pertenece a otra bodega", () => {
    const otraBodegaId = Number(
      db.prepare("INSERT INTO bodega (nombre, nombre_original) VALUES ('OTRA', 'Otra')").run().lastInsertRowid,
    );
    expect(() => getProductoEnBodega(db, otraBodegaId, fx.productoId)).toThrow(ApiError);
  });

  it("resuelve un producto por código de barras (FR-004a)", () => {
    const producto = buscarProductoPorCodigoBarras(db, fx.bodegaId, "7001");
    expect(producto?.id).toBe(fx.productoId);
  });

  it("devuelve null (no lanza) cuando el código no coincide con ningún producto (FR-004b)", () => {
    const producto = buscarProductoPorCodigoBarras(db, fx.bodegaId, "NO-EXISTE");
    expect(producto).toBeNull();
  });

  it("un producto sin ID no se puede buscar por código de barras (queda sin código)", () => {
    const productoId = Number(
      db
        .prepare(
          `INSERT INTO producto (bodega_id, nr_articulo, nombre, nombre_original, codigo_barras, identidad, frecuencia, unidad_base)
           VALUES (?, NULL, 'GUASCAS', 'Guascas', NULL, 'NOMBRE:GUASCAS', 0, 'Kilogram')`,
        )
        .run(fx.bodegaId).lastInsertRowid,
    );
    const producto = getProductoEnBodega(db, fx.bodegaId, productoId);
    expect(producto.identidad).toBe("NOMBRE:GUASCAS");
    expect(buscarProductoPorCodigoBarras(db, fx.bodegaId, "")).toBeNull();
  });
});
