import { useEffect, useRef } from "react";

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
 * Incluye gestión y captura de foco (a11y) para navegación accesible por teclado.
 */
export function AlertModal({ title, message, variant = "warning", options, onChoose }: AlertModalProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const titleId = "alert-modal-title";
  const descId = "alert-modal-desc";

  useEffect(() => {
    // Enfocar el primer botón al abrir el modal
    const buttons = boxRef.current?.querySelectorAll<HTMLButtonElement>("button");
    if (buttons && buttons.length > 0) {
      buttons[0].focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        const focusables = boxRef.current?.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (!focusables || focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div
      className="modal-overlay"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descId}
    >
      <div ref={boxRef} className={`modal-box ${variant}`}>
        <h2 id={titleId} className="modal-title">
          {title}
        </h2>
        <p id={descId}>{message}</p>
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

