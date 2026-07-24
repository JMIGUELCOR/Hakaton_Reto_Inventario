import { useEffect, useState } from "react";
import { BigButton } from "../components/BigButton";
import { AlertModal } from "../components/AlertModal";
import { DuplicateModal } from "../components/DuplicateModal";
import { ErrorBanner } from "../components/ErrorBanner";
import { api } from "../api/client";
import { ApiClientError, type ValidarResponse } from "../api/types";
import { useSession } from "../state/session";
import { handleApiError } from "../state/errors";

/**
 * Paso 5: confirmación (FR-008/FR-009/FR-013) — resumen en lenguaje natural
 * y confirmación explícita Sí/No antes de guardar (Principio II: la IA no
 * decide sin confirmación). Resuelve, en orden de precedencia: unidad
 * inválida → discrepancia de voz (US5) → anomalía (US3) → duplicado (US4).
 */
export function ConfirmStep() {
  const { state, dispatch } = useSession();
  const [validado, setValidado] = useState<ValidarResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [correcting, setCorrecting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [anomaliaResuelta, setAnomaliaResuelta] = useState(false);
  const [resolviendoDuplicado, setResolviendoDuplicado] = useState(false);
  const [cantidadEfectiva, setCantidadEfectiva] = useState(() => parseFloat(state.cantidad));
  const [vozResuelta, setVozResuelta] = useState(false);
  const [vozInfo, setVozInfo] = useState<{ valor: number | null; coincide: boolean | null } | null>(null);

  const bodegaId = state.bodega!.id;

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .validar(bodegaId, {
        productoId: state.producto!.id,
        cantidad: cantidadEfectiva,
        unidad: state.unidad!,
        vozTranscript: vozResuelta ? undefined : (state.vozTranscript ?? undefined),
      })
      .then((data) => {
        setValidado(data);
        setVozInfo((prev) => prev ?? data.voz); // conserva el cotejo original para trazabilidad
      })
      .catch((e) => handleApiError(e, dispatch, setError))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cantidadEfectiva, vozResuelta, reloadKey]);

  async function confirmar(resolucion?: "reemplazar" | "sumar") {
    setSaving(true);
    try {
      await api.confirmar(bodegaId, {
        productoId: state.producto!.id,
        cantidad: cantidadEfectiva,
        unidad: state.unidad!,
        resolucion: resolucion ?? null,
        vozValor: vozInfo?.valor ?? undefined,
        vozCoincidio: vozInfo?.coincide ?? undefined,
      });
      dispatch({ type: "GO_TO_PRODUCT" }); // sigue contando en la misma bodega (FR-014)
    } catch (e) {
      setSaving(false);
      // Otra tablet contó el mismo producto mientras esta estaba en la
      // confirmación (FR-017): el backend responde 409. Re-validamos para
      // que aparezca el modal de duplicado en vez de dejar la pantalla colgada.
      if (e instanceof ApiClientError && e.status === 409) {
        setResolviendoDuplicado(false);
        setReloadKey((k) => k + 1);
        return;
      }
      handleApiError(e, dispatch, setError);
    }
  }

  if (error) {
    return (
      <div className="screen">
        <h1 className="screen-title">Ocurrió un problema</h1>
        <ErrorBanner message={error} onRetry={() => setReloadKey((k) => k + 1)} />
        <BigButton variant="secondary" onClick={() => dispatch({ type: "BACK_TO_QUANTITY" })}>
          Volver
        </BigButton>
      </div>
    );
  }

  if (loading) return <div className="screen">Preparando confirmación…</div>;

  // 1) Unidad inválida (bloqueante, máxima precedencia).
  const unidadInvalida = validado?.alertas.find((a) => a.tipo === "UNIDAD_INVALIDA");
  if (unidadInvalida) {
    return (
      <div className="screen">
        <h1 className="screen-title">Corrige la unidad</h1>
        <AlertModal
          title="Unidad no válida"
          message={unidadInvalida.mensaje}
          variant="danger"
          options={[{ label: "Corregir unidad", value: "ok", variant: "danger" }]}
          onChoose={() => dispatch({ type: "GO_TO_UNIT" })}
        />
      </div>
    );
  }

  // 2) Discrepancia voz-vs-tablet (US5, FR-022/FR-024) — bloqueante hasta resolver.
  const discrepanciaVoz = validado?.alertas.find((a) => a.tipo === "DISCREPANCIA_VOZ");
  if (discrepanciaVoz && !vozResuelta) {
    return (
      <div className="screen">
        <h1 className="screen-title">La voz y la tablet no coinciden</h1>
        <AlertModal
          title="¿Cuál cantidad es la correcta?"
          message={discrepanciaVoz.mensaje}
          variant="danger"
          options={[
            { label: `Usar lo dicho (${discrepanciaVoz.vozValor})`, value: "usar_voz", variant: "secondary" },
            { label: `Usar lo digitado (${discrepanciaVoz.cantidadTablet})`, value: "usar_tablet", variant: "success" },
          ]}
          onChoose={(value) => {
            const elegido = value === "usar_voz" ? discrepanciaVoz.vozValor! : discrepanciaVoz.cantidadTablet!;
            setCantidadEfectiva(elegido);
            setVozResuelta(true);
          }}
        />
      </div>
    );
  }

  // 3) Anomalía vs. histórico (US3) — no bloquea, pero exige confirmación extra.
  const anomalia = validado?.alertas.find((a) => a.tipo === "ANOMALIA");
  if (anomalia && !anomaliaResuelta) {
    return (
      <div className="screen">
        <h1 className="screen-title">Cantidad inusual</h1>
        <AlertModal
          title="¿Estás seguro de esta cantidad?"
          message={anomalia.mensaje}
          variant="warning"
          options={[
            { label: "Corregir cantidad", value: "corregir", variant: "secondary" },
            { label: "Sí, es correcto", value: "confirmar", variant: "success" },
          ]}
          onChoose={(value) => {
            if (value === "confirmar") {
              setAnomaliaResuelta(true);
            } else {
              dispatch({ type: "BACK_TO_QUANTITY" });
            }
          }}
        />
      </div>
    );
  }

  // 4) Duplicado en la sesión (US4) — reemplazar/sumar ES la confirmación explícita.
  const duplicado = validado?.alertas.find((a) => a.tipo === "DUPLICADO");
  if (duplicado && !resolviendoDuplicado) {
    return (
      <div className="screen">
        <h1 className="screen-title">Producto duplicado</h1>
        <div className="summary-box">{validado?.resumen}</div>
        <DuplicateModal
          alerta={duplicado}
          onResolve={(resolucion) => {
            setResolviendoDuplicado(true);
            confirmar(resolucion);
          }}
        />
      </div>
    );
  }

  return (
    <div className="screen">
      <h1 className="screen-title">Confirmar registro</h1>

      <div className="summary-box" aria-live="polite">
        {validado?.resumen}
      </div>
      {anomaliaResuelta && (
        <p className="muted" aria-live="polite">
          ⚠️ Confirmaste una cantidad fuera de lo habitual.
        </p>
      )}
      {vozResuelta && (
        <p className="muted" aria-live="polite">
          🎤 Se corrigió una discrepancia entre voz y tablet.
        </p>
      )}

      {!correcting ? (
        <div className="button-row">
          <BigButton variant="danger" onClick={() => setCorrecting(true)} disabled={saving}>
            No
          </BigButton>
          <BigButton variant="success" onClick={() => confirmar()} disabled={saving}>
            {saving ? "Guardando…" : "Sí"}
          </BigButton>
        </div>
      ) : (
        <div className="button-row">
          <BigButton variant="secondary" onClick={() => dispatch({ type: "GO_TO_PRODUCT" })}>
            Elegir otro producto
          </BigButton>
          <BigButton variant="secondary" onClick={() => dispatch({ type: "BACK_TO_QUANTITY" })}>
            Corregir cantidad/unidad
          </BigButton>
        </div>
      )}
    </div>
  );
}
