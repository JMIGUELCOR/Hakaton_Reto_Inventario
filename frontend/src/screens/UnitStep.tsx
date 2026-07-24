import { useEffect, useState } from "react";
import { Card } from "../components/Card";
import { ErrorBanner } from "../components/ErrorBanner";
import { TopBar } from "../components/TopBar";
import { api } from "../api/client";
import type { UnidadPermitida } from "../api/types";
import { useSession } from "../state/session";
import { handleApiError } from "../state/errors";

const ICONOS: Record<string, string> = {
  Kilogram: "⚖️",
  Liter: "🧴",
  Portion: "🍽️",
  Unidad: "🔢",
  Caja: "📦",
  Bolsa: "🛍️",
  Botella: "🍾",
};

const NOMBRES: Record<string, string> = {
  Kilogram: "Kilogramos",
  Liter: "Litros",
  Portion: "Porción",
  Unidad: "Unidad",
  Caja: "Caja",
  Bolsa: "Bolsa",
  Botella: "Botella",
};

/**
 * Paso 4: unidad (FR-006/FR-007) — solo se muestran los íconos de las
 * unidades válidas para el producto seleccionado.
 */
export function UnitStep() {
  const { state, dispatch } = useSession();
  const [unidades, setUnidades] = useState<UnidadPermitida[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function cargar() {
    setLoading(true);
    setError(null);
    api
      .unidadesDeProducto(state.producto!.id)
      .then((data) => setUnidades(data))
      .catch((e) => handleApiError(e, dispatch, setError))
      .finally(() => setLoading(false));
  }

  useEffect(cargar, [state.producto]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) {
    return (
      <div className="screen">
        <h1 className="screen-title">{state.producto!.nombre}</h1>
        <ErrorBanner message={error} onRetry={cargar} />
      </div>
    );
  }

  if (loading) return <div className="screen">Cargando…</div>;

  if (unidades.length === 0) {
    return (
      <div className="screen">
        <h1 className="screen-title">Sin unidades disponibles</h1>
        <p className="muted">
          Este producto no tiene ninguna unidad válida registrada en el catálogo. No se puede
          continuar el registro.
        </p>
        <button
          type="button"
          className="big-button secondary"
          onClick={() => dispatch({ type: "GO_TO_PRODUCT" })}
        >
          Volver a productos
        </button>
      </div>
    );
  }

  return (
    <div className="screen">
      <TopBar onBack={() => dispatch({ type: "GO_BACK" })} />
      <h1 className="screen-title">{state.producto!.nombre}</h1>
      <p className="screen-subtitle">¿En qué unidad lo contaste?</p>

      <div className="card-grid">
        {unidades.map((u) => (
          <Card
            key={u.unidad}
            icon={ICONOS[u.unidad] ?? "❓"}
            label={NOMBRES[u.unidad] ?? u.unidad}
            onSelect={() => dispatch({ type: "SELECT_UNIDAD", unidad: u.unidad })}
          />
        ))}
      </div>
    </div>
  );
}
