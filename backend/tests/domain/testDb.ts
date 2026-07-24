import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(__dirname, "../../src/db/schema.sql");

/** Crea una base SQLite en memoria con el schema real, para tests de dominio aislados. */
export function createTestDb(): Database.Database {
  const db = new Database(":memory:");
  db.pragma("foreign_keys = ON");
  db.exec(fs.readFileSync(schemaPath, "utf-8"));
  return db;
}

export interface Fixture {
  bodegaId: number;
  productoId: number;
}

/** Siembra una bodega + un producto "Harina" con unidades e histórico, para reusar en varios tests. */
export function seedHarinaFixture(db: Database.Database): Fixture {
  const bodegaId = Number(
    db.prepare("INSERT INTO bodega (nombre, nombre_original) VALUES (?, ?)").run("ALMACÉN AYB", "Almacén AyB")
      .lastInsertRowid,
  );

  const productoId = Number(
    db
      .prepare(
        `INSERT INTO producto (bodega_id, nr_articulo, nombre, nombre_original, codigo_barras, identidad, frecuencia, unidad_base)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
      )
      .run(bodegaId, "7001", "HARINA HAZ DE OROS 5KG", "Harina Haz de Oros 5kg", "7001", "ID:7001", "Kilogram")
      .lastInsertRowid,
  );

  db.prepare("INSERT INTO unidad_por_producto (producto_id, unidad, factor_a_base) VALUES (?, 'Kilogram', 1)").run(
    productoId,
  );
  db.prepare(
    "INSERT INTO unidad_por_producto (producto_id, unidad, factor_a_base) VALUES (?, 'Bolsa', 1)",
  ).run(productoId);

  db.prepare(
    "INSERT INTO historico_existencias (producto_id, valor_habitual, muestras, origen) VALUES (?, 9, 6, 'seed-xlsx')",
  ).run(productoId);

  return { bodegaId, productoId };
}
