import { useEffect, useState } from "react";
import { Card } from "../components/Card";
import { BigButton } from "../components/BigButton";
import { BarcodeScanner } from "../components/BarcodeScanner";
import { ErrorBanner } from "../components/ErrorBanner";
import { TopBar } from "../components/TopBar";
import { api, setToken } from "../api/client";
import { ApiClientError, type ProductoResumen } from "../api/types";
import { useSession } from "../state/session";
import { handleApiError } from "../state/errors";

/**
 * Paso 2: selección de producto (FR-002/FR-003/FR-004/FR-004a/FR-004b).
 * Lista priorizada + "ver más" (exploración visual, sin texto) + escaneo.
 */
export function ProductPick() {
  const { state, dispatch } = useSession();
  const bodegaId = state.bodega!.id;

  const [items, setItems] = useState<ProductoResumen[]>([]);
  const [cursor, setCursor] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);

  function cargarInicial() {
    setLoading(true);
    setError(null);
    api
      .productos(bodegaId)
      .then((page) => {
        setItems(page.items);
        setCursor(page.nextCursor);
      })
      .catch((e) => handleApiError(e, dispatch, setError))
      .finally(() => setLoading(false));
  }

  useEffect(cargarInicial, [bodegaId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadMore() {
    if (cursor === null) return;
    setLoadingMore(true);
    try {
      const page = await api.productos(bodegaId, cursor);
      setItems((prev) => [...prev, ...page.items]);
      setCursor(page.nextCursor);
    } catch (e) {
      handleApiError(e, dispatch, setError);
    } finally {
      setLoadingMore(false);
    }
  }

  function selectProducto(p: ProductoResumen) {
    dispatch({ type: "SELECT_PRODUCTO", producto: { ...p, unidadBase: p.unidadBase } });
  }

  async function handleBarcode(codigo: string) {
    setScanning(false);
    try {
      const producto = await api.productoPorCodigo(bodegaId, codigo);
      selectProducto({ id: producto.id, nombre: producto.nombre, unidadBase: producto.unidadBase, frecuencia: 0 });
    } catch (e) {
      if (e instanceof ApiClientError && e.code === "CODIGO_NO_ENCONTRADO") {
        setScanMessage("Ese código no está en el catálogo de esta bodega. Sigue buscando en la lista.");
      } else if (e instanceof ApiClientError && e.status === 401) {
        handleApiError(e, dispatch, setError);
      } else {
        setScanMessage("No se pudo leer el código. Intenta de nuevo o busca en la lista.");
      }
    }
  }

  function logout() {
    setToken(null);
    dispatch({ type: "LOGOUT" });
  }

  async function finalizarConteo() {
    try {
      await api.cerrarSesion(bodegaId);
    } catch (e) {
      handleApiError(e, dispatch, setError);
      return;
    }
    dispatch({ type: "GO_BACK" }); // vuelve a la selección de bodega
  }

  const contados = new Set(state.contadosIds);

  return (
    <div className="screen">
      <TopBar operarioNombre={state.operario?.nombre} onBack={() => dispatch({ type: "GO_BACK" })} onLogout={logout} />
      <h1 className="screen-title">{state.bodega!.nombre}</h1>
      <p className="screen-subtitle">
        Elige el producto que vas a contar
        {contados.size > 0 ? ` · ${contados.size} ya contados` : ""}
      </p>

      <BigButton
        variant="secondary"
        onClick={() => {
          setScanMessage(null);
          setScanning(true);
        }}
      >
        📷 Escanear código de barras
      </BigButton>
      {scanMessage && (
        <p className="muted" aria-live="polite">
          {scanMessage}
        </p>
      )}

      {error ? (
        <ErrorBanner message={error} onRetry={cargarInicial} />
      ) : loading ? (
        <p className="muted">Cargando productos…</p>
      ) : (
        <>
          <div className="card-grid">
            {items.map((p) => (
              <Card
                key={p.id}
                label={p.nombre}
                subtitle={p.unidadBase}
                badge={contados.has(p.id) ? "✓" : undefined}
                onSelect={() => selectProducto(p)}
              />
            ))}
          </div>
          {cursor !== null && (
            <BigButton variant="secondary" onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? "Cargando…" : "Ver más productos"}
            </BigButton>
          )}
          <BigButton variant="secondary" onClick={finalizarConteo}>
            Finalizar conteo de esta bodega
          </BigButton>
        </>
      )}

      {scanning && <BarcodeScanner onDetected={handleBarcode} onClose={() => setScanning(false)} />}
    </div>
  );
}
