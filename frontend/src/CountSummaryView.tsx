import type { CountSummary } from "./countSummary";

interface CountSummaryViewProps {
  summary: CountSummary;
  onReturn: () => void;
}

function formatQuantity(value: number) {
  return String(value).replace(".", ",");
}

function formatDifference(value: number) {
  const sign = value > 0 ? "+" : "";
  return `${sign}${formatQuantity(value)}`;
}

const metricLabels: Array<[keyof CountSummary["metrics"], string]> = [
  ["confirmedRecords", "Conteos confirmados"],
  ["uniqueProductReferences", "Referencias únicas"],
  ["differingFromReferenceStock", "Diferentes al stock esperado"],
  ["confirmedAnomalies", "Anomalías confirmadas"],
];

export function CountSummaryView({ summary, onReturn }: CountSummaryViewProps) {
  return (
    <section className="screen count-summary-screen" aria-labelledby="count-summary-title">
      <div className="summary-heading">
        <div>
          <p className="eyebrow">SESIÓN EN CURSO</p>
          <h1 id="count-summary-title">Resumen de la sesión</h1>
          <p className="lead">
            Cada registro conserva su unidad y contexto original.
          </p>
        </div>
        <button className="secondary-action summary-return" type="button" onClick={onReturn}>
          <span aria-hidden="true">←</span> Volver al conteo
        </button>
      </div>

      <dl className="summary-metrics" aria-label="Métricas de la sesión">
        {metricLabels.map(([key, label]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{summary.metrics[key]}</dd>
          </div>
        ))}
      </dl>

      {summary.events.length === 0 ? (
        <div className="summary-empty">
          <h2>Sin registros en esta sesión</h2>
          <p>Todavía no hay conteos confirmados.</p>
        </div>
      ) : (
        <div className="summary-events" aria-label="Registros confirmados">
          {summary.events.map((event) => (
            <article
              key={event.recordId}
              className="summary-event"
              aria-label={`Conteo ${event.productReference}`}
            >
              <div className="summary-event-heading">
                <div>
                  <h2>{event.productName}</h2>
                  <p>Ref. {event.productReference}</p>
                </div>
                <span
                  className={
                    event.anomalyConfirmed
                      ? "anomaly-status confirmed"
                      : "anomaly-status"
                  }
                >
                  {event.anomalyConfirmed
                    ? "Anomalía confirmada"
                    : "Sin anomalía confirmada"}
                </span>
              </div>
              <dl className="summary-event-details">
                <div>
                  <dt>Cantidad contada</dt>
                  <dd>
                    {formatQuantity(event.quantity)} {event.unit}
                  </dd>
                </div>
                <div>
                  <dt>Stock esperado</dt>
                  <dd>
                    {event.expectedStock === null
                      ? "No disponible"
                      : `${formatQuantity(event.expectedStock)} ${event.unit}`}
                  </dd>
                </div>
                <div>
                  <dt>Diferencia</dt>
                  <dd>
                    {event.difference === null
                      ? "No disponible"
                      : `${formatDifference(event.difference)} ${event.unit}`}
                  </dd>
                </div>
                <div>
                  <dt>Bodega física</dt>
                  <dd>{event.warehouseName}</dd>
                </div>
                <div>
                  <dt>Inventario base</dt>
                  <dd>{event.inventoryBaseName}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
