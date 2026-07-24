import { Router } from "express";
import { config } from "../config.js";
import { getDb } from "../db/index.js";
import type { Alerta, RegistroConteoRow, SesionConteoRow } from "../domain/types.js";
import { getProductoEnBodega } from "../domain/catalog.js";
import { getUnidadValida } from "../domain/units.js";
import { toUnidadBase } from "../domain/convert.js";
import { buildResumen } from "../domain/summary.js";
import { checkAnomalia } from "../domain/anomaly.js";
import { findRegistroExistente, reemplazarRegistro, sumarARegistro } from "../domain/duplicates.js";
import { matchVoiceToTablet } from "../domain/voice-match.js";
import { requireAuth } from "./_auth-middleware.js";
import { ApiError } from "./errors.js";
import { parseCantidad, parseId, parseResolucion, type Resolucion } from "./validate.js";
import { broadcastRegistroActualizado, broadcastRegistroNuevo } from "../realtime/session.js";

export const countsRouter = Router();
countsRouter.use(requireAuth);

/**
 * Sesión de conteo activa por bodega (FR-016): si ya existe una activa se
 * reutiliza (compartida entre operarios/tablets — FR-017); si no, se crea.
 */
function getOrCreateSesionActiva(db: ReturnType<typeof getDb>, bodegaId: number): SesionConteoRow {
  const existente = db
    .prepare("SELECT * FROM sesion_conteo WHERE bodega_id = ? AND estado = 'activa'")
    .get(bodegaId) as SesionConteoRow | undefined;
  if (existente) return existente;

  const { lastInsertRowid } = db
    .prepare("INSERT INTO sesion_conteo (bodega_id, estado) VALUES (?, 'activa')")
    .run(bodegaId);
  return db.prepare("SELECT * FROM sesion_conteo WHERE id = ?").get(lastInsertRowid) as SesionConteoRow;
}

interface ValidarBody {
  productoId: number;
  cantidad: number;
  unidad: string;
  /** Transcripción cruda de la Web Speech API (US5); el backend la parsea y coteja (FR-021/FR-022). */
  vozTranscript?: string;
}

/**
 * POST /api/sesiones/:bodegaId/validar — valida un borrador SIN persistir
 * (contracts/rest-api.md). Orden de precedencia de alertas (edge case de
 * spec 001): UNIDAD_INVALIDA → DISCREPANCIA_VOZ → ANOMALIA → DUPLICADO.
 */
countsRouter.post("/sesiones/:bodegaId/validar", (req, res) => {
  const db = getDb();
  const bodegaId = parseId(req.params.bodegaId, "bodegaId");
  const body = (req.body ?? {}) as ValidarBody;
  const productoId = parseId(body.productoId, "productoId");
  const cantidad = parseCantidad(body.cantidad);
  const unidadNombre = typeof body.unidad === "string" ? body.unidad : "";

  const producto = getProductoEnBodega(db, bodegaId, productoId);
  const resumen = buildResumen({ cantidad, unidad: unidadNombre, producto: producto.nombre });

  const alertas: Alerta[] = [];

  // Función de IA #2: validar unidades permitidas (FR-006/FR-007).
  const unidad = getUnidadValida(db, producto.id, unidadNombre);
  if (!unidad) {
    alertas.push({
      tipo: "UNIDAD_INVALIDA",
      mensaje: `"${unidadNombre}" no es una unidad válida para ${producto.nombre}.`,
      bloqueante: true,
    });
  }

  // Doble captura por voz (US5): cotejo determinístico voz-vs-tablet,
  // independiente de si la unidad es válida (se compara la cantidad en la
  // unidad que el operario está digitando, antes de convertir a base).
  let vozValor: number | null = null;
  let vozCoincidio: boolean | null = null;
  if (typeof body.vozTranscript === "string" && body.vozTranscript.trim()) {
    const match = matchVoiceToTablet(body.vozTranscript, cantidad);
    vozValor = match.vozValor;
    vozCoincidio = match.coincide;
    if (match.coincide === false) {
      alertas.push({
        tipo: "DISCREPANCIA_VOZ",
        mensaje: `Dijiste ${match.vozValor} pero digitaste ${cantidad}. ¿Cuál es el correcto?`,
        bloqueante: true,
        opciones: ["usar_voz", "usar_tablet"],
        vozValor: match.vozValor ?? undefined,
        cantidadTablet: cantidad,
      });
    }
  }

  if (unidad) {
    const cantidadBase = toUnidadBase(cantidad, unidad.factor_a_base);

    // Función de IA #3: detectar anomalías contra el histórico (FR-010/FR-011).
    const anomalia = checkAnomalia(db, producto.id, cantidadBase, config.anomalyThreshold, config.minMuestras);
    if (anomalia.activa && anomalia.esAnomalia) {
      alertas.push({
        tipo: "ANOMALIA",
        mensaje: `Lo habitual en esta bodega es ~${anomalia.valorHabitual} ${producto.unidad_base}. ¿Confirmas ${cantidadBase}?`,
        bloqueante: false,
        valorHabitual: anomalia.valorHabitual,
      });
    }

    // Función de IA #4: prevenir duplicados (FR-012) — considera todos los
    // registros de la sesión compartida de la bodega, no solo este dispositivo.
    const sesion = getOrCreateSesionActiva(db, bodegaId);
    const existente = findRegistroExistente(db, sesion.id, producto.id);
    if (existente) {
      alertas.push({
        tipo: "DUPLICADO",
        mensaje: `Ya registraste ${producto.nombre} en esta sesión (${existente.cantidad} ${existente.unidad}). ¿Reemplazar o sumar?`,
        opciones: ["reemplazar", "sumar"],
        registroExistente: { cantidad: existente.cantidad, unidad: existente.unidad },
      });
    }
  }

  res.json({ resumen, alertas, unidadValida: Boolean(unidad), voz: { valor: vozValor, coincide: vozCoincidio } });
});

interface ConfirmarBody {
  productoId: number;
  cantidad: number;
  unidad: string;
  resolucion?: Resolucion | null;
  vozValor?: number;
  vozCoincidio?: boolean;
}

/**
 * POST /api/sesiones/:bodegaId/confirmar — persiste el registro SOLO tras el
 * "Sí" explícito del operario (FR-013, Principio II). Reaplica catálogo/
 * unidad como guarda de defensa, y resuelve duplicados (FR-012).
 */
countsRouter.post("/sesiones/:bodegaId/confirmar", (req, res) => {
  const db = getDb();
  const bodegaId = parseId(req.params.bodegaId, "bodegaId");
  const body = (req.body ?? {}) as ConfirmarBody;
  const productoId = parseId(body.productoId, "productoId");
  const cantidad = parseCantidad(body.cantidad);
  const unidadNombre = typeof body.unidad === "string" ? body.unidad : "";
  const resolucion = parseResolucion(body.resolucion);
  const operarioId = req.operario!.operarioId;
  const operarioNombre = req.operario!.nombre;

  const producto = getProductoEnBodega(db, bodegaId, productoId);
  const unidad = getUnidadValida(db, producto.id, unidadNombre);
  if (!unidad) {
    throw new ApiError(422, "UNIDAD_INVALIDA", `"${unidadNombre}" no es una unidad válida para este producto.`);
  }

  const sesion = getOrCreateSesionActiva(db, bodegaId);
  const cantidadBase = toUnidadBase(cantidad, unidad.factor_a_base);
  const vozCoincidio = typeof body.vozCoincidio === "boolean" ? (body.vozCoincidio ? 1 : 0) : null;
  const vozValor = typeof body.vozValor === "number" && Number.isFinite(body.vozValor) ? body.vozValor : null;

  // La detección de duplicado + la escritura se hacen en una transacción para
  // que sean atómicas; junto con el índice único (sesion_id, producto_id) esto
  // cierra la carrera entre tablets que confirman el mismo producto a la vez
  // (FR-012/FR-017). Un choque con el índice se traduce en 409, igual que un
  // duplicado normal, para que el cliente re-valide.
  const persistir = db.transaction(() => {
    const existente = findRegistroExistente(db, sesion.id, producto.id);

    if (existente) {
      if (!resolucion) {
        throw new ApiError(
          409,
          "DUPLICADO_SIN_RESOLUCION",
          "Este producto ya fue registrado en la sesión; indica si reemplazar o sumar.",
        );
      }
      if (resolucion === "reemplazar") {
        reemplazarRegistro(db, existente.id, {
          cantidadBase,
          unidadBase: producto.unidad_base,
          operarioId,
          vozValor,
          vozCoincidio,
        });
        return { registroId: existente.id, cantidadBaseFinal: cantidadBase, esActualizacion: true };
      }
      const total = sumarARegistro(db, existente, cantidadBase, producto.unidad_base, operarioId, vozValor, vozCoincidio);
      return { registroId: existente.id, cantidadBaseFinal: total, esActualizacion: true };
    }

    const { lastInsertRowid } = db
      .prepare(
        `INSERT INTO registro_conteo
          (sesion_id, bodega_id, producto_id, operario_id, cantidad, unidad, cantidad_base, voz_valor, voz_coincidio)
         VALUES (@sesionId, @bodegaId, @productoId, @operarioId, @cantidad, @unidad, @cantidadBase, @vozValor, @vozCoincidio)`,
      )
      .run({
        sesionId: sesion.id,
        bodegaId,
        productoId: producto.id,
        operarioId,
        cantidad,
        unidad: unidadNombre,
        cantidadBase,
        vozValor,
        vozCoincidio,
      });

    // FR-002: la lista de productos se prioriza por frecuencia de conteo.
    // Se incrementa al registrar un producto por primera vez en la sesión,
    // para que los productos más contados suban en la lista con el uso.
    db.prepare("UPDATE producto SET frecuencia = frecuencia + 1 WHERE id = ?").run(producto.id);

    return { registroId: Number(lastInsertRowid), cantidadBaseFinal: cantidadBase, esActualizacion: false };
  });

  let registroId: number;
  let cantidadBaseFinal: number;
  let esActualizacion = false;
  try {
    const result = persistir();
    registroId = result.registroId;
    cantidadBaseFinal = result.cantidadBaseFinal;
    esActualizacion = result.esActualizacion;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (e instanceof Error && /UNIQUE constraint/i.test(e.message)) {
      throw new ApiError(
        409,
        "DUPLICADO_SIN_RESOLUCION",
        "Este producto acaba de ser registrado en la sesión; indica si reemplazar o sumar.",
      );
    }
    throw e;
  }

  const registroActualizado = db
    .prepare("SELECT * FROM registro_conteo WHERE id = ?")
    .get(registroId) as RegistroConteoRow;

  const broadcastPayload = {
    sesionId: sesion.id,
    registroId,
    productoId: producto.id,
    identidad: producto.identidad,
    cantidadBase: registroActualizado.cantidad_base,
    unidad: registroActualizado.unidad,
    operario: operarioNombre,
    creadoEn: registroActualizado.creado_en,
    ...(esActualizacion && resolucion ? { resolucion } : {}),
  };

  if (esActualizacion) {
    broadcastRegistroActualizado(bodegaId, broadcastPayload);
  } else {
    broadcastRegistroNuevo(bodegaId, broadcastPayload);
  }

  res.status(201).json({ registroId, cantidadBase: cantidadBaseFinal, sesionId: sesion.id });
});

/**
 * POST /api/sesiones/:bodegaId/cerrar — finaliza la sesión de conteo activa de
 * la bodega. Sin esto, la detección de duplicados compararía contra conteos de
 * días anteriores para siempre; cerrar la sesión hace que el próximo conteo
 * arranque una nueva sesión limpia (spec 001: la sesión es una "visita activa").
 */
countsRouter.post("/sesiones/:bodegaId/cerrar", (req, res) => {
  const db = getDb();
  const bodegaId = parseId(req.params.bodegaId, "bodegaId");
  const info = db
    .prepare("UPDATE sesion_conteo SET estado = 'cerrada' WHERE bodega_id = ? AND estado = 'activa'")
    .run(bodegaId);
  res.json({ cerradas: info.changes });
});
