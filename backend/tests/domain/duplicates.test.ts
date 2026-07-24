import { beforeEach, describe, expect, it } from "vitest";
import type Database from "better-sqlite3";
import {
  findRegistroExistente,
  reemplazarRegistro,
  sumarARegistro,
} from "../../src/domain/duplicates.js";
import type { RegistroConteoRow } from "../../src/domain/types.js";
import { createTestDb, seedHarinaFixture, type Fixture } from "./testDb.js";

function insertSesion(db: Database.Database, bodegaId: number): number {
  return Number(
    db.prepare("INSERT INTO sesion_conteo (bodega_id, estado) VALUES (?, 'activa')").run(bodegaId)
      .lastInsertRowid,
  );
}

function insertRegistro(
  db: Database.Database,
  sesionId: number,
  bodegaId: number,
  productoId: number,
  operarioId: number,
  cantidad: number,
  unidad: string,
  cantidadBase: number,
): RegistroConteoRow {
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO registro_conteo (sesion_id, bodega_id, producto_id, operario_id, cantidad, unidad, cantidad_base)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(sesionId, bodegaId, productoId, operarioId, cantidad, unidad, cantidadBase);
  return db.prepare("SELECT * FROM registro_conteo WHERE id = ?").get(lastInsertRowid) as RegistroConteoRow;
}

describe("duplicates", () => {
  let db: Database.Database;
  let fx: Fixture;
  let sesionId: number;
  let operarioId: number;

  beforeEach(() => {
    db = createTestDb();
    fx = seedHarinaFixture(db);
    sesionId = insertSesion(db, fx.bodegaId);
    operarioId = Number(
      db.prepare("INSERT INTO operario (nombre, pin_hash) VALUES ('Test', 'hash')").run().lastInsertRowid,
    );
  });

  it("no encuentra duplicado si el producto no fue registrado antes en la sesión", () => {
    expect(findRegistroExistente(db, sesionId, fx.productoId)).toBeNull();
  });

  it("encuentra el registro existente del mismo producto en la sesión (FR-012)", () => {
    insertRegistro(db, sesionId, fx.bodegaId, fx.productoId, operarioId, 9, "Kilogram", 9);
    const existente = findRegistroExistente(db, sesionId, fx.productoId);
    expect(existente?.cantidad_base).toBe(9);
  });

  it("reemplazar sobrescribe la cantidad anterior", () => {
    const existente = insertRegistro(db, sesionId, fx.bodegaId, fx.productoId, operarioId, 9, "Kilogram", 9);
    reemplazarRegistro(db, existente.id, {
      cantidadBase: 15,
      unidadBase: "Kilogram",
      operarioId,
      vozValor: null,
      vozCoincidio: null,
    });
    const actualizado = findRegistroExistente(db, sesionId, fx.productoId);
    expect(actualizado?.cantidad_base).toBe(15);
  });

  it("sumar acumula sobre la cantidad existente, respetando la unidad base (1 Caja + 3 Unidad)", () => {
    // Simula: "1 Caja" de un producto Unidad-base con factor_a_base=12 → cantidad_base=12
    const existente = insertRegistro(db, sesionId, fx.bodegaId, fx.productoId, operarioId, 1, "Caja", 12);
    const total = sumarARegistro(db, existente, 3, "Kilogram", operarioId, null, null); // "3 Unidad" ya convertido a base=3
    expect(total).toBe(15);
    const actualizado = findRegistroExistente(db, sesionId, fx.productoId);
    expect(actualizado?.cantidad_base).toBe(15);
    expect(actualizado?.unidad).toBe("Kilogram"); // queda en unidad base, no en "Caja"
  });
});
