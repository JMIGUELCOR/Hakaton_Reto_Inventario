import { Router } from "express";
import { getDb } from "../db/index.js";
import { requireAuth } from "./_auth-middleware.js";
import { parseId, queryString } from "./validate.js";

export const exportRouter = Router();
exportRouter.use(requireAuth);

interface ExportRow {
  nrArticulo: string | null;
  cantidad: number;
  unidad: string;
  bodega: string;
  operario: string;
  creadoEn: string;
}

/**
 * GET /api/bodegas/:id/export — formato limpio listo para Oracle My
 * Inventory (FR-015): Nr.Articulo, cantidad, unidad + metadatos.
 */
/**
 * Escapa un valor para CSV: entrecomilla y duplica comillas internas, y
 * neutraliza la inyección de fórmulas (CSV/formula injection). Un valor que
 * empieza con =, +, -, @, tab o CR se ejecutaría como fórmula al abrir el
 * CSV en Excel/Sheets; se le antepone un apóstrofo para forzar texto. Este
 * export está pensado justamente para abrirse en herramientas de oficina/ERP.
 */
function csvCell(value: unknown): string {
  let s = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  return `"${s.replace(/"/g, '""')}"`;
}

exportRouter.get("/bodegas/:id/export", (req, res) => {
  const db = getDb();
  const bodegaId = parseId(req.params.id, "id de bodega");
  const formato = queryString(req.query.formato) === "json" ? "json" : "csv";

  const rows = db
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
    .all(bodegaId) as ExportRow[];

  if (formato === "json") {
    return res.json(rows);
  }

  const header = "Nr.Articulo,cantidad,unidad,bodega,operario,creado_en";
  const csvRows = rows.map((r) =>
    [r.nrArticulo ?? "", r.cantidad, r.unidad, r.bodega, r.operario, r.creadoEn].map(csvCell).join(","),
  );
  const csv = [header, ...csvRows].join("\n");

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="bodega-${bodegaId}-export.csv"`);
  res.send(csv);
});
