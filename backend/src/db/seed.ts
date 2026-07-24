import { createHash } from "node:crypto";
import XLSX from "xlsx";
import { config } from "../config.js";
import { computeIdentity, normalizeName } from "../domain/normalize.js";
import { getDb, resetDb } from "./index.js";

/**
 * Mapea cada hoja de stock del Excel a un nombre de bodega legible.
 * "BODEGAS DISPONIBLES" se excluye: es una lista de referencia de ~48
 * ubicaciones físicas sin datos de producto/stock asociados, así que no sirve
 * como entidad Bodega para este feature (spec 001, Assumptions: la lista real
 * de almacenes proviene del catálogo existente — Almacén Suministros,
 * Restaurante Fuentes, Kiosco Taquilla, Zoológico, etc.).
 */
const SHEET_TO_BODEGA: Record<string, string> = {
  "STOCK ALMACEN  SUMINISTROS": "Almacén Suministros",
  "STOCK ALMACEN AYB ": "Almacén AyB",
  "STOCK RESTAURANTE FUENTES AYB": "Restaurante Fuentes AyB",
  "STOCK RESTAURANTE FUENTES SUMIN": "Restaurante Fuentes Suministros",
  "STOCK KIOSCO TAQUILLA AYB": "Kiosco Taquilla AyB",
  "STOCK KIOSCO PISCIGIROS AYB": "Kiosco Piscigiros AyB",
  ZOOLOGICO: "Zoológico",
  "ZOOLOGICO SUMINISTROS": "Zoológico Suministros",
};

/**
 * Unidades permitidas por unidad base (FR-006). El Excel solo trae la unidad
 * base real (Unidad/Kilogram/Liter/Portion); las unidades de empaque
 * (Caja/Bolsa/Botella) del reto se ofrecen como alternativas equivalentes
 * SOLO para productos que se cuentan por unidad discreta, con un factor de
 * conversión razonable por defecto (12 unidades por caja). Los productos que
 * se pesan/miden (Kilogram/Liter) o se preparan (Portion) solo aceptan su
 * propia unidad base: no hay dato en el Excel para derivar un empaque
 * equivalente en peso/volumen sin inventarlo.
 */
const UNIDADES_PERMITIDAS: Record<string, Array<{ unidad: string; factorABase: number }>> = {
  Kilogram: [{ unidad: "Kilogram", factorABase: 1 }],
  Liter: [{ unidad: "Liter", factorABase: 1 }],
  Portion: [{ unidad: "Portion", factorABase: 1 }],
  Unidad: [
    { unidad: "Unidad", factorABase: 1 },
    { unidad: "Caja", factorABase: 12 },
    { unidad: "Bolsa", factorABase: 1 },
    { unidad: "Botella", factorABase: 1 },
  ],
};

const OPERARIOS_DEMO = [
  { nombre: "Ana Torres", pin: "1234" },
  { nombre: "Carlos Ruiz", pin: "2345" },
  { nombre: "Beatriz López", pin: "3456" },
  { nombre: "Diego Martínez", pin: "4567" },
];

function hashPin(pin: string): string {
  return createHash("sha256").update(pin).digest("hex");
}

function toCleanString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  return s.length > 0 ? s : null;
}

function toNumber(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

function main() {
  console.log(`Reiniciando base de datos en ${config.dbPath}...`);
  resetDb();
  const db = getDb();

  console.log(`Leyendo Excel fuente: ${config.seedXlsxPath}`);
  const workbook = XLSX.readFile(config.seedXlsxPath);

  const insertBodega = db.prepare(
    "INSERT INTO bodega (nombre, nombre_original) VALUES (@nombre, @nombreOriginal)",
  );
  const insertProducto = db.prepare(`
    INSERT OR IGNORE INTO producto
      (bodega_id, nr_articulo, nombre, nombre_original, codigo_barras, identidad, frecuencia, unidad_base)
    VALUES (@bodegaId, @nrArticulo, @nombre, @nombreOriginal, @codigoBarras, @identidad, 0, @unidadBase)
  `);
  const selectProductoId = db.prepare(
    "SELECT id FROM producto WHERE bodega_id = ? AND identidad = ?",
  );
  const insertUnidad = db.prepare(`
    INSERT OR IGNORE INTO unidad_por_producto (producto_id, unidad, factor_a_base)
    VALUES (@productoId, @unidad, @factorABase)
  `);
  const insertHistorico = db.prepare(`
    INSERT OR IGNORE INTO historico_existencias (producto_id, valor_habitual, muestras, origen)
    VALUES (@productoId, @valorHabitual, @muestras, 'seed-xlsx')
  `);
  const insertOperario = db.prepare(
    "INSERT INTO operario (nombre, pin_hash) VALUES (@nombre, @pinHash)",
  );

  let totalProductos = 0;
  let totalOmitidos = 0;

  const seedTransaction = db.transaction(() => {
    for (const [sheetName, bodegaNombre] of Object.entries(SHEET_TO_BODEGA)) {
      const sheet = workbook.Sheets[sheetName];
      if (!sheet) {
        console.warn(`⚠️  Hoja no encontrada: "${sheetName}" — se omite.`);
        continue;
      }

      const { lastInsertRowid: bodegaId } = insertBodega.run({
        nombre: normalizeName(bodegaNombre),
        nombreOriginal: bodegaNombre,
      });

      // Parseo por posición de columna (no por nombre de encabezado) porque
      // una hoja trae el encabezado con typo ("CANTIDA" en vez de "CANTIDAD").
      // Columnas: [0]=correlativo, [1]=Nr.Artículo, [2]=Artículo, [3]=Unidad, [4]=SD
      const rows: unknown[][] = XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        defval: null,
        range: 1, // saltar fila de encabezado
      });

      for (const row of rows) {
        const nombreOriginal = toCleanString(row[2]);
        const unidadBaseRaw = toCleanString(row[3]);
        if (!nombreOriginal || !unidadBaseRaw) {
          totalOmitidos++;
          continue; // fila vacía / de relleno
        }
        if (!UNIDADES_PERMITIDAS[unidadBaseRaw]) {
          console.warn(`⚠️  Unidad base desconocida "${unidadBaseRaw}" en "${nombreOriginal}" — se omite.`);
          totalOmitidos++;
          continue;
        }

        const nrArticulo = toCleanString(row[1]);
        const nombre = normalizeName(nombreOriginal);
        const identidad = computeIdentity(nrArticulo, nombre);
        const sd = toNumber(row[4]);

        const insercion = insertProducto.run({
          bodegaId,
          nrArticulo,
          nombre,
          nombreOriginal,
          // Simplificación de siembra: el Excel no trae código de barras real;
          // se usa el Nr.Artículo como código proxy para poder demostrar el
          // escaneo (FR-004a) en el MVP. Productos sin ID quedan sin código.
          codigoBarras: nrArticulo,
          identidad,
          unidadBase: unidadBaseRaw,
        });

        if (insercion.changes === 0) {
          // El INSERT OR IGNORE no insertó: ya existía esta identidad en la
          // bodega (fila repetida en la hoja). Sus unidades e histórico ya se
          // sembraron con la primera aparición.
          totalOmitidos++;
          continue;
        }

        // Se usa el id de la inserción en vez de volver a consultar por
        // identidad: ahorra una consulta por producto (~1.400 en total).
        const productoId = Number(insercion.lastInsertRowid);

        for (const u of UNIDADES_PERMITIDAS[unidadBaseRaw]) {
          insertUnidad.run({ productoId, unidad: u.unidad, factorABase: u.factorABase });
        }

        // Atajo de datos MVP (spec 001, Assumptions / FR-011): se precarga el
        // histórico como si ya existieran los 6 meses mínimos, usando |SD|
        // como valor habitual de referencia. Si SD es 0 no se crea histórico:
        // sin una referencia real, cualquier cantidad se desviaría "infinito"
        // del valor habitual y dispararía una anomalía falsa (p. ej. contar 0
        // en un producto vacío, que es un caso legítimo). Sin histórico, la
        // detección de anomalías queda inactiva para ese producto (anomaly.ts).
        if (Math.abs(sd) > 0) {
          insertHistorico.run({
            productoId,
            valorHabitual: Math.abs(sd),
            muestras: config.minMuestras,
          });
        }

        totalProductos++;
      }
    }

    for (const op of OPERARIOS_DEMO) {
      insertOperario.run({ nombre: op.nombre, pinHash: hashPin(op.pin) });
    }
  });

  seedTransaction();

  console.log(`✅ Seed completo: ${totalProductos} productos, ${totalOmitidos} filas omitidas.`);
  console.log(`   Operarios de demo (PIN): ${OPERARIOS_DEMO.map((o) => `${o.nombre}=${o.pin}`).join(", ")}`);
}

main();
