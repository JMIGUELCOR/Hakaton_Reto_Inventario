import { useEffect, useMemo, useReducer, useRef, useState } from "react";

import {
  countFlowReducer,
  createInitialCountFlowState,
  type CountFlowState,
} from "./countFlow";
import { CountSummaryView } from "./CountSummaryView";
import { deriveCountSummary } from "./countSummary";
import { stockCatalogResult } from "./data/stockCatalog";
import type {
  CatalogInventoryBase,
  CatalogProduct,
  CatalogWarehouse,
  StockCatalog,
} from "./data/stock.types";

interface AppProps {
  catalog?: StockCatalog | null;
  catalogError?: Error | null;
}

interface ContextBarProps {
  state: CountFlowState;
  warehouse: CatalogWarehouse | undefined;
  inventoryBase: CatalogInventoryBase | undefined;
  onSwitchSource: () => void;
  onResetContext: () => void;
  onOpenSummary: () => void;
  resetTriggerRef: React.RefObject<HTMLButtonElement>;
}

function countLabel(total: number) {
  return `${total} ${total === 1 ? "conteo" : "conteos"}`;
}

function formatQuantity(value: string | number) {
  return String(value).replace(".", ",");
}

function formatReferenceStock(value: number | null, unit: string) {
  return value === null ? "No disponible" : `${formatQuantity(value)} ${unit}`;
}

function ContextBar({
  state,
  warehouse,
  inventoryBase,
  onSwitchSource,
  onResetContext,
  onOpenSummary,
  resetTriggerRef,
}: ContextBarProps) {
  return (
    <header className="context-bar" role="region" aria-label="Contexto del conteo">
      <button
        ref={resetTriggerRef}
        className="context-item"
        type="button"
        aria-label={`Reiniciar contexto desde bodega física ${warehouse?.name ?? ""}`}
        onClick={onResetContext}
      >
        <span>Bodega física</span>
        <strong>{warehouse?.name ?? "Sin seleccionar"}</strong>
      </button>
      <button
        className="context-item"
        type="button"
        disabled={!inventoryBase}
        aria-label={
          inventoryBase
            ? `Cambiar inventario base ${inventoryBase.displayName}`
            : "Inventario base sin seleccionar"
        }
        onClick={onSwitchSource}
      >
        <span>Inventario base</span>
        <strong>{inventoryBase?.displayName ?? "Sin seleccionar"}</strong>
      </button>
      <button
        className="count-pill"
        type="button"
        aria-label={`${countLabel(state.confirmed.length)}. Ver resumen`}
        onClick={onOpenSummary}
      >
        <strong>{countLabel(state.confirmed.length)}</strong>
        <span>Ver resumen</span>
        <span className="arrow" aria-hidden="true">→</span>
      </button>
    </header>
  );
}

function ScreenHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="screen-heading">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {description ? <p className="lead">{description}</p> : null}
    </div>
  );
}

function DataError({ error }: { error: Error | null }) {
  return (
    <main className="app-shell">
      <div className="tablet-frame">
        <section className="screen error-screen" role="alert">
          <ScreenHeading
            eyebrow="CATÁLOGO NO DISPONIBLE"
            title="No se pudo validar el catálogo de inventario."
            description="La aplicación se detuvo para no presentar datos sin reconciliar."
          />
          {error ? <code>{error.message}</code> : null}
        </section>
      </div>
    </main>
  );
}

export function App({
  catalog = stockCatalogResult.catalog,
  catalogError = stockCatalogResult.error,
}: AppProps) {
  const [state, dispatch] = useReducer(
    countFlowReducer,
    undefined,
    createInitialCountFlowState,
  );
  const [query, setQuery] = useState("");
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [presentation, setPresentation] = useState<"capture" | "summary">("capture");
  const quantityInputRef = useRef<HTMLInputElement>(null);
  const anomalyCorrectionRef = useRef<HTMLButtonElement>(null);
  const resetConfirmRef = useRef<HTMLButtonElement>(null);
  const resetTriggerRef = useRef<HTMLButtonElement>(null);

  const warehouse = catalog?.getWarehouseById(state.warehouseId ?? "");
  const inventoryBase = catalog?.getInventoryBaseById(state.inventoryBaseId ?? "");
  const selectedProduct = catalog?.getProductById(
    state.inventoryBaseId ?? "",
    state.productId ?? "",
  );
  const sourceProducts = useMemo(
    () =>
      catalog && state.inventoryBaseId
        ? catalog.getProductsForBase(state.inventoryBaseId)
        : [],
    [catalog, state.inventoryBaseId],
  );
  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("es");
    if (!normalizedQuery) return sourceProducts;
    return sourceProducts.filter((product) =>
      [
        product.identity.articleNumber,
        product.identity.article,
        product.identity.unit,
      ]
        .join(" ")
        .toLocaleLowerCase("es")
        .includes(normalizedQuery),
    );
  }, [query, sourceProducts]);
  const countSummary = useMemo(
    () =>
      catalog
        ? deriveCountSummary(state.confirmed, catalog)
        : {
            metrics: {
              confirmedRecords: 0,
              uniqueProductReferences: 0,
              differingFromReferenceStock: 0,
              confirmedAnomalies: 0,
            },
            events: [],
          },
    [catalog, state.confirmed],
  );

  useEffect(() => {
    setQuery("");
  }, [state.inventoryBaseId]);

  useEffect(() => {
    if (state.step === "quantity") quantityInputRef.current?.focus();
  }, [state.step]);

  useEffect(() => {
    if (!state.anomalyDialogOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    anomalyCorrectionRef.current?.focus();
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") dispatch({ type: "DISMISS_ANOMALY" });
    };
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("keydown", onEscape);
      previouslyFocused?.focus();
    };
  }, [state.anomalyDialogOpen]);

  useEffect(() => {
    if (!resetDialogOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    resetConfirmRef.current?.focus();
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setResetDialogOpen(false);
    };
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("keydown", onEscape);
      previouslyFocused?.focus();
    };
  }, [resetDialogOpen]);

  if (!catalog) return <DataError error={catalogError} />;

  function selectWarehouse(candidate: CatalogWarehouse) {
    if (!catalog?.getWarehouseById(candidate.id)) return;
    dispatch({ type: "SELECT_WAREHOUSE", warehouseId: candidate.id });
  }

  function selectSource(candidate: CatalogInventoryBase) {
    if (!catalog?.getInventoryBaseById(candidate.id)) return;
    dispatch({ type: "SELECT_SOURCE", inventoryBaseId: candidate.id });
  }

  function selectProduct(candidate: CatalogProduct) {
    if (
      !state.inventoryBaseId ||
      !catalog?.getProductById(state.inventoryBaseId, candidate.identity.id)
    ) {
      return;
    }
    dispatch({
      type: "SELECT_PRODUCT",
      productId: candidate.identity.id,
      unit: candidate.identity.unit,
      referenceStock: candidate.referenceStock,
    });
  }

  function pressQuantityKey(key: string) {
    if (key === "back") {
      dispatch({ type: "SET_QUANTITY", quantity: state.quantity.slice(0, -1) });
      return;
    }
    if (key === "." && (state.quantity.includes(".") || state.quantity.length === 0)) {
      return;
    }
    dispatch({ type: "SET_QUANTITY", quantity: `${state.quantity}${key}` });
  }

  const countedProductIds = new Set(
    state.confirmed
      .filter((record) => record.inventoryBaseId === state.inventoryBaseId)
      .map((record) => record.productId),
  );

  return (
    <main className="app-shell">
      <div className="tablet-frame">
        {state.warehouseId ? (
          <ContextBar
            state={state}
            warehouse={warehouse}
            inventoryBase={inventoryBase}
            onSwitchSource={() => dispatch({ type: "START_SOURCE_SWITCH" })}
            onResetContext={() => setResetDialogOpen(true)}
            onOpenSummary={() => setPresentation("summary")}
            resetTriggerRef={resetTriggerRef}
          />
        ) : null}

        <div className="screen-stack">
          {presentation === "summary" ? (
            <CountSummaryView
              summary={countSummary}
              onReturn={() => setPresentation("capture")}
            />
          ) : (
            <>
          {state.step === "warehouse" ? (
            <section className="screen no-context-screen">
              <ScreenHeading
                eyebrow="INICIO DE SESIÓN"
                title="¿Dónde estás contando?"
                description="Elegí el lugar físico. Todavía no estamos seleccionando el inventario base."
              />
              <div className="option-grid warehouse-grid" aria-label="Bodegas físicas">
                {catalog.physicalWarehouses.map((item) => (
                  <button
                    key={item.id}
                    className="option-card"
                    type="button"
                    onClick={() => selectWarehouse(item)}
                  >
                    <span>
                      <strong>{item.name}</strong>
                      <small>Bodega física {String(item.provenance.sequence).padStart(2, "0")}</small>
                    </span>
                    <span className="arrow" aria-hidden="true">→</span>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          {state.step === "source" ? (
            <section className="screen">
              <ScreenHeading
                eyebrow="CONTEXTO DE INVENTARIO"
                title="¿Qué fuente vas a utilizar?"
                description="Esta selección carga las referencias. No cambia la bodega física."
              />
              <div className="option-grid source-grid" aria-label="Fuentes de inventario">
                {catalog.inventoryBases.map((base) => (
                  <button
                    key={base.id}
                    className="option-card"
                    type="button"
                    onClick={() => selectSource(base)}
                  >
                    <span>
                      <strong>{base.displayName}</strong>
                      <small>
                        {catalog.getProductsForBase(base.id).length} referencias disponibles
                      </small>
                    </span>
                    <span className="arrow" aria-hidden="true">→</span>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          {state.step === "catalog" && inventoryBase ? (
            <section className="screen">
              <ScreenHeading
                eyebrow="CATÁLOGO FILTRADO"
                title="¿Qué producto vas a contar?"
                description="El nombre orienta; la referencia confirma la identidad."
              />
              <label className="search-box">
                <span aria-hidden="true">⌕</span>
                <span className="sr-only">Buscar producto</span>
                <input
                  name="product-search"
                  autoComplete="off"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar por nombre o referencia…"
                  aria-label="Buscar producto"
                />
              </label>
              {sourceProducts.length === 0 ? (
                <p className="empty-state">
                  Esta fuente no tiene referencias identificadas para seleccionar.
                </p>
              ) : filteredProducts.length === 0 ? (
                <p className="empty-state">No hay resultados para esta búsqueda.</p>
              ) : (
                <div
                  className="product-list"
                  role="group"
                  aria-label="Productos disponibles"
                >
                  {filteredProducts.map((product) => {
                    const counted = countedProductIds.has(product.identity.id);
                    const referenceStock =
                      product.referenceStock === null
                        ? "No disponible"
                        : formatQuantity(product.referenceStock);
                    return (
                      <button
                        key={product.identity.id}
                        className={counted ? "product-row counted" : "product-row"}
                        type="button"
                        aria-label={`${product.identity.articleNumber} ${product.identity.article}. Referencia ${product.identity.articleNumber}, unidad ${product.identity.unit}, stock esperado ${referenceStock}`}
                        onClick={() => selectProduct(product)}
                      >
                        <strong>{product.identity.article}</strong>
                        <span
                          className="product-metadata"
                          role="group"
                          aria-label={`Datos del producto: referencia ${product.identity.articleNumber}, unidad ${product.identity.unit}, stock esperado ${referenceStock}`}
                        >
                          Ref. {product.identity.articleNumber} · {product.identity.unit} · SD{" "}
                          {referenceStock}
                        </span>
                        {counted ? <span className="counted-label">Contado</span> : null}
                        <span className="arrow" aria-hidden="true">→</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          ) : null}

          {state.step === "quantity" && selectedProduct ? (
            <section className="screen">
              <ScreenHeading eyebrow="CAPTURA" title="Ingresá la cantidad encontrada" />
              <div className="quantity-layout">
                <article className="product-summary">
                  <span className="field-label">Producto seleccionado</span>
                  <h2>{selectedProduct.identity.article}</h2>
                  <div className="product-facts">
                    <div>
                      <small>Referencia</small>
                      <strong>{selectedProduct.identity.articleNumber}</strong>
                    </div>
                    <div>
                      <small>Unidad</small>
                      <strong>{selectedProduct.identity.unit}</strong>
                    </div>
                  </div>
                  <label className="quantity-box">
                    <span className="sr-only">Cantidad contada</span>
                    <input
                      ref={quantityInputRef}
                      name="counted-quantity"
                      autoComplete="off"
                      value={state.quantity}
                      readOnly
                      inputMode="none"
                      aria-label="Cantidad contada"
                      placeholder="0"
                    />
                    <small>{selectedProduct.identity.unit}</small>
                  </label>
                </article>
                <div className="keypad-panel">
                  <div className="keypad" aria-label="Teclado numérico">
                    {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"].map(
                      (key) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => pressQuantityKey(key)}
                          aria-label={key === "back" ? "Borrar último dígito" : key}
                        >
                          {key === "back" ? "⌫" : key === "." ? "," : key}
                        </button>
                      ),
                    )}
                  </div>
                  <button
                    className="primary-action"
                    type="button"
                    disabled={!state.quantity}
                    onClick={() => dispatch({ type: "REVIEW_QUANTITY" })}
                  >
                    Revisar cantidad <span aria-hidden="true">→</span>
                  </button>
                </div>
              </div>
            </section>
          ) : null}

          {state.step === "review" && selectedProduct ? (
            <section className="screen">
              <ScreenHeading
                eyebrow="ANTES DE GUARDAR"
                title="Revisá el registro"
                description="La unidad viene del catálogo y no puede modificarse en esta pantalla."
              />
              <article className="review-grid">
                <div>
                  <small>Bodega física</small>
                  <strong>{warehouse?.name}</strong>
                </div>
                <div>
                  <small>Inventario base</small>
                  <strong>{inventoryBase?.displayName}</strong>
                </div>
                <div>
                  <small>Producto</small>
                  <strong>
                    {selectedProduct.identity.article} · Ref. {selectedProduct.identity.articleNumber}
                  </strong>
                </div>
                <div>
                  <small>Cantidad</small>
                  <strong>
                    {formatQuantity(state.quantity)} {selectedProduct.identity.unit}
                  </strong>
                </div>
                <div className="expected-stock" data-testid="reference-stock">
                  <small>Stock esperado</small>
                  <strong>
                    {formatReferenceStock(
                      selectedProduct.referenceStock,
                      selectedProduct.identity.unit,
                    )}
                  </strong>
                  <span>
                    {selectedProduct.referenceStock === null
                      ? "No hay una referencia disponible para comparar."
                      : `${selectedProduct.provenance.sheet} · fila ${selectedProduct.provenance.row}`}
                  </span>
                </div>
              </article>
              <div className="review-actions">
                <button
                  className="secondary-action"
                  type="button"
                  onClick={() => dispatch({ type: "CORRECT_QUANTITY" })}
                >
                  Corregir
                </button>
                <button
                  className="primary-action"
                  type="button"
                  onClick={() => dispatch({ type: "REQUEST_SAVE" })}
                >
                  Validar y guardar <span aria-hidden="true">✓</span>
                </button>
              </div>
            </section>
          ) : null}

          {state.step === "success" && selectedProduct ? (
            <section className="screen success-screen">
              <div className="success-icon" aria-hidden="true">✓</div>
              <h1>Conteo confirmado</h1>
              <p>El dato quedó validado y conserva todo su contexto.</p>
              <div className="success-summary">
                <div>
                  <small>Producto</small>
                  <strong>{selectedProduct.identity.article}</strong>
                </div>
                <div>
                  <small>Referencia</small>
                  <strong>{selectedProduct.identity.articleNumber}</strong>
                </div>
                <div>
                  <small>Cantidad</small>
                  <strong>
                    {formatQuantity(state.quantity)} {selectedProduct.identity.unit}
                  </strong>
                </div>
              </div>
              <button
                className="primary-action success-action"
                type="button"
                onClick={() => dispatch({ type: "CONTINUE_COUNTING" })}
              >
                Contar otro producto <span aria-hidden="true">→</span>
              </button>
            </section>
          ) : null}
            </>
          )}
        </div>

        {state.anomalyDialogOpen && selectedProduct ? (
          <div className="modal-backdrop">
            <div
              className="anomaly-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="anomaly-title"
            >
              <div className="anomaly-heading">
                <div className="warning-icon" aria-hidden="true">!</div>
                <div>
                  <p className="eyebrow">VALIDACIÓN ANTES DEL ERP</p>
                  <h2 id="anomaly-title">Esta cantidad parece inusual</h2>
                </div>
              </div>
              <div className="comparison">
                <div className="comparison-box counted-value">
                  <small>Registraste</small>
                  <strong>
                    {formatQuantity(state.quantity)} {selectedProduct.identity.unit}
                  </strong>
                </div>
                <b>vs.</b>
                <div className="comparison-box">
                  <small>Referencia</small>
                  <strong>
                    ≈{" "}
                    {formatReferenceStock(
                      selectedProduct.referenceStock,
                      selectedProduct.identity.unit,
                    )}
                  </strong>
                </div>
              </div>
              <p className="anomaly-reason">
                La cantidad está muy lejos de la referencia del inventario base. Verificá
                si agregaste u omitiste un cero.
              </p>
              <div className="dialog-actions">
                <button
                  ref={anomalyCorrectionRef}
                  className="primary-action"
                  type="button"
                  onClick={() => dispatch({ type: "CORRECT_QUANTITY" })}
                >
                  Corregir cantidad
                </button>
                <button
                  className="secondary-action"
                  type="button"
                  onClick={() => dispatch({ type: "CONFIRM_ANOMALY" })}
                >
                  Confirmar excepción
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {resetDialogOpen ? (
          <div className="modal-backdrop">
            <div
              className="reset-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="reset-title"
            >
              <h2 id="reset-title">¿Reiniciar el contexto?</h2>
              <p>
                Se limpiarán la bodega, la fuente, el producto y el borrador. Los conteos
                confirmados permanecerán intactos.
              </p>
              <div className="dialog-actions">
                <button
                  ref={resetConfirmRef}
                  className="primary-action"
                  type="button"
                  onClick={() => {
                    setResetDialogOpen(false);
                    dispatch({ type: "RESET_CONTEXT" });
                  }}
                >
                  Confirmar reinicio
                </button>
                <button
                  className="secondary-action"
                  type="button"
                  onClick={() => setResetDialogOpen(false)}
                >
                  Mantener contexto
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}
