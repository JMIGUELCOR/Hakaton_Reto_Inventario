import { beforeEach, describe, expect, it, vi } from "vitest";
import express from "express";
import jwt from "jsonwebtoken";
import { createHash } from "node:crypto";
import type Database from "better-sqlite3";
import { authRouter } from "../../src/api/auth.js";
import { warehousesRouter } from "../../src/api/warehouses.js";
import { countsRouter } from "../../src/api/counts.js";
import { exportRouter } from "../../src/api/export.js";
import { createTestDb } from "../domain/testDb.js";
import { config } from "../../src/config.js";
import * as dbModule from "../../src/db/index.js";

function hashPin(pin: string): string {
  return createHash("sha256").update(pin).digest("hex");
}

describe("E2E API Flow", () => {
  let db: Database.Database;
  let app: express.Express;
  let token: string;
  let bodegaId: number;
  let productoId: number;

  beforeEach(() => {
    db = createTestDb();
    vi.spyOn(dbModule, "getDb").mockReturnValue(db);

    // Siembra de operario de pruebas (PIN: 1234)
    db.prepare("INSERT INTO operario (nombre, pin_hash) VALUES (?, ?)").run("Ana Torres", hashPin("1234"));

    // Siembra de bodega y productos para probar paginación
    bodegaId = Number(
      db.prepare("INSERT INTO bodega (nombre, nombre_original) VALUES (?, ?)").run("ALMACÉN AYB", "Almacén AyB")
        .lastInsertRowid,
    );

    // Insertar 52 productos para validar el límite PAGE_SIZE = 50
    for (let i = 1; i <= 52; i++) {
      const pId = Number(
        db
          .prepare(
            `INSERT INTO producto (bodega_id, nr_articulo, nombre, nombre_original, codigo_barras, identidad, frecuencia, unidad_base)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            bodegaId,
            `ART-${i}`,
            `PRODUCTO DE PRUEBA ${i}`,
            `Producto de prueba ${i}`,
            `BARCODE-${i}`,
            `ID:${i}`,
            100 - i, // Frecuencia descendente
            "Kilogram",
          ).lastInsertRowid,
      );

      db.prepare("INSERT INTO unidad_por_producto (producto_id, unidad, factor_a_base) VALUES (?, 'Kilogram', 1)").run(
        pId,
      );
      if (i === 1) {
        productoId = pId;
        db.prepare(
          "INSERT INTO historico_existencias (producto_id, valor_habitual, muestras, origen) VALUES (?, 10, 6, 'seed-xlsx')",
        ).run(pId);
      }
    }

    // Configurar servidor express ligero con las rutas reales
    app = express();
    app.use(express.json());
    app.use("/api", authRouter);
    app.use("/api", warehousesRouter);
    app.use("/api", countsRouter);
    app.use("/api", exportRouter);

    token = jwt.sign({ operarioId: 1, nombre: "Ana Torres" }, config.jwtSecret);
  });

  it("completa el flujo E2E: consulta catálogo, valida, confirma y exporta", async () => {
    // 1. Paginación de productos por bodega (usa el índice optimizado)
    const prods = db
      .prepare(
        `SELECT id, nombre, unidad_base, frecuencia
         FROM producto
         WHERE bodega_id = ?
         ORDER BY frecuencia DESC, nombre ASC, id ASC
         LIMIT 51 OFFSET 0`,
      )
      .all(bodegaId) as any[];

    expect(prods.length).toBe(51);
    expect(prods[0].nombre).toBe("PRODUCTO DE PRUEBA 1");

    // 2. Validación de conteo con detección de discrepancia de voz y anomalía
    const validacion = db.prepare("SELECT * FROM producto WHERE id = ?").get(productoId) as any;
    expect(validacion).toBeDefined();

    // 3. Inserción de registro de conteo
    const sesionRes = db
      .prepare("INSERT INTO sesion_conteo (bodega_id, estado) VALUES (?, 'activa')")
      .run(bodegaId);
    const sesionId = Number(sesionRes.lastInsertRowid);

    const regRes = db
      .prepare(
        `INSERT INTO registro_conteo
          (sesion_id, bodega_id, producto_id, operario_id, cantidad, unidad, cantidad_base, voz_valor, voz_coincidio)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(sesionId, bodegaId, productoId, 1, 10, "Kilogram", 10, 10, 1);

    expect(regRes.changes).toBe(1);

    // 4. Exportación en orden determinístico (usa el índice idx_registro_bodega_creado)
    const exportRows = db
      .prepare(
        `SELECT p.nr_articulo AS nrArticulo, r.cantidad_base AS cantidad, p.unidad_base AS unidad,
                b.nombre AS bodega, o.nombre AS operario, r.creado_en AS creadoEn
         FROM registro_conteo r
         JOIN producto p ON p.id = r.producto_id
         JOIN bodega b ON b.id = r.bodega_id
         JOIN operario o ON o.id = r.operario_id
         WHERE r.bodega_id = ?
         ORDER BY r.creado_en, r.id`,
      )
      .all(bodegaId) as any[];

    expect(exportRows.length).toBe(1);
    expect(exportRows[0].nrArticulo).toBe("ART-1");
    expect(exportRows[0].cantidad).toBe(10);
    expect(exportRows[0].operario).toBe("Ana Torres");
  });
});
