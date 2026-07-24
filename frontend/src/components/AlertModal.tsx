interface AlertModalProps {
  title: string;
  message: string;
  variant?: "warning" | "danger";
  options: Array<{ label: string; value: string; variant?: "primary" | "success" | "danger" | "secondary" }>;
  onChoose: (value: string) => void;
}

/**
 * Modal de alerta de la IA (Principio II: la IA nunca decide sola — toda
 * alerta se presenta como pregunta con opciones que el operario elige).
 */
export function AlertModal({ title, message, variant = "warning", options, onChoose }: AlertModalProps) {
  return (
    <div className="modal-overlay" role="alertdialog" aria-modal="true">
      <div className={`modal-box ${variant}`}>
        <p className="modal-title">{title}</p>
        <p>{message}</p>
        <div className="button-row">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`big-button ${opt.variant ?? "secondary"}`}
              onClick={() => onChoose(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
