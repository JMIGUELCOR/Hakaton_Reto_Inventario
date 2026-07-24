import { Router } from "express";
import { getDb } from "../db/index.js";
import type { ProductoRow, UnidadPorProductoRow } from "../domain/types.js";
import { buscarProductoPorCodigoBarras } from "../domain/catalog.js";
import { requireAuth } from "./_auth-middleware.js";
import { errorBody } from "./errors.js";
import { parseId } from "./validate.js";

export const warehousesRouter = Router();
warehousesRouter.use(requireAuth);

const PAGE_SIZE = 50;

/** GET /api/bodegas — tarjetas del Paso 1 (FR-001). */
warehousesRouter.get("/bodegas", (_req, res) => {
  const db = getDb();
  const bodegas = db.prepare("SELECT id, nombre FROM bodega ORDER BY nombre").all();
  res.json(bodegas);
});

/**
 * GET /api/bodegas/:id/productos — lista priorizada por frecuencia (FR-002),
 * con paginación por offset para explorar catálogos grandes sin buscador de
 * texto (FR-004).
 *
 * Se usa OFFSET y no un cursor keyset porque el orden (frecuencia DESC,
 * nombre ASC) no coincide con el orden de inserción por id: un cursor
 * `id > ?` saltaría o duplicaría productos. `cursor` se interpreta como el
 * offset de la siguiente página.
 */
warehousesRouter.get("/bodegas/:id/productos", (req, res) => {
  const db = getDb();
  const bodegaId = parseId(req.params.id, "id de bodega");
  const rawCursor = Number(req.query.cursor);
  const offset = Number.isFinite(rawCursor) && rawCursor > 0 ? Math.floor(rawCursor) : 0;

  const rows = db
    .prepare(
      `SELECT id, nombre, unidad_base, frecuencia
       FROM producto
       WHERE bodega_id = ?
       ORDER BY frecuencia DESC, nombre ASC, id ASC
       LIMIT ? OFFSET ?`,
    )
    .all(bodegaId, PAGE_SIZE + 1, offset) as ProductoRow[];

  const hasMore = rows.length > PAGE_SIZE;
  const items = (hasMore ? rows.slice(0, PAGE_SIZE) : rows).map((p) => ({
    id: p.id,
    nombre: p.nombre,
    unidadBase: p.unidad_base,
    frecuencia: p.frecuencia,
  }));

  res.json({
    items,
    nextCursor: hasMore ? offset + PAGE_SIZE : null,
  });
});

/** GET /api/bodegas/:id/productos/por-codigo/:codigo — escaneo (FR-004a/FR-004b). */
warehousesRouter.get("/bodegas/:id/productos/por-codigo/:codigo", (req, res) => {
  const db = getDb();
  const bodegaId = parseId(req.params.id, "id de bodega");
  const producto = buscarProductoPorCodigoBarras(db, bodegaId, req.params.codigo);

  if (!producto) {
    return res
      .status(404)
      .json(errorBody("CODIGO_NO_ENCONTRADO", "No se encontró ningún producto con ese código."));
  }

  res.json({ id: producto.id, nombre: producto.nombre, unidadBase: producto.unidad_base });
});

/** GET /api/productos/:id/unidades — unidades permitidas del producto (FR-006). */
warehousesRouter.get("/productos/:id/unidades", (req, res) => {
  const db = getDb();
  const productoId = parseId(req.params.id, "id de producto");
  const unidades = db
    .prepare("SELECT unidad, factor_a_base FROM unidad_por_producto WHERE producto_id = ?")
    .all(productoId) as UnidadPorProductoRow[];

  res.json(unidades.map((u) => ({ unidad: u.unidad, factorABase: u.factor_a_base })));
});
