import { useEffect, useState } from "react";
import { Card } from "../components/Card";
import { ErrorBanner } from "../components/ErrorBanner";
import { TopBar } from "../components/TopBar";
import { api, setToken } from "../api/client";
import type { Bodega } from "../api/types";
import { useSession } from "../state/session";
import { handleApiError } from "../state/errors";

/** Paso 1: selección de almacén (FR-001) — tarjetas grandes, sin texto libre. */
export function WarehousePick() {
  const { state, dispatch } = useSession();
  const [bodegas, setBodegas] = useState<Bodega[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function cargar() {
    setLoading(true);
    setError(null);
    api
      .bodegas()
      .then((data) => setBodegas(data))
      .catch((e) => handleApiError(e, dispatch, setError))
      .finally(() => setLoading(false));
  }

  useEffect(cargar, []); // eslint-disable-line react-hooks/exhaustive-deps

  function logout() {
    setToken(null);
    dispatch({ type: "LOGOUT" });
  }

  return (
    <div className="screen">
      <TopBar operarioNombre={state.operario?.nombre} onLogout={logout} />
      <h1 className="screen-title">Hola, {state.operario?.nombre.split(" ")[0]}</h1>
      <p className="screen-subtitle">Elige el almacén que vas a contar</p>

      {error ? (
        <ErrorBanner message={error} onRetry={cargar} />
      ) : loading ? (
        <p className="muted">Cargando bodegas…</p>
      ) : (
        <div className="card-grid">
          {bodegas.map((b) => (
            <Card key={b.id} icon="🏬" label={b.nombre} onSelect={() => dispatch({ type: "SELECT_BODEGA", bodega: b })} />
          ))}
        </div>
      )}
    </div>
  );
}
