import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import type { IScannerControls } from "@zxing/browser";

interface BarcodeScannerProps {
  onDetected: (codigo: string) => void;
  onClose: () => void;
}

/**
 * Escaneo de código de barras (FR-004a) como vía alterna y rápida de
 * identificación. Si la cámara no está disponible, se cierra sin bloquear —
 * el operario sigue con la navegación visual (FR-004b).
 */
export function BarcodeScanner({ onDetected, onClose }: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const modalBoxRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let controls: IScannerControls | undefined;
    let cancelled = false;
    const reader = new BrowserMultiFormatReader();

    reader
      .decodeFromVideoDevice(undefined, videoRef.current ?? undefined, (result) => {
        if (result && !cancelled) {
          cancelled = true;
          controls?.stop();
          onDetected(result.getText());
        }
      })
      .then((c) => {
        controls = c;
      })
      .catch(() => {
        setError("No se pudo acceder a la cámara. Puedes seguir buscando el producto en la lista.");
      });

    const buttons = modalBoxRef.current?.querySelectorAll<HTMLButtonElement>("button");
    if (buttons && buttons.length > 0) {
      buttons[0].focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "Tab") {
        const focusables = modalBoxRef.current?.querySelectorAll<HTMLElement>(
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

    return () => {
      cancelled = true;
      controls?.stop();
      document.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="barcode-title">
      <div ref={modalBoxRef} className="modal-box">
        <h2 id="barcode-title" className="modal-title">
          Escanea el código de barras
        </h2>
        {error ? (
          <p className="muted">{error}</p>
        ) : (
          <video ref={videoRef} style={{ width: "100%", borderRadius: 12 }} muted playsInline />
        )}
        <button type="button" className="big-button secondary" onClick={onClose}>
          Volver a la lista
        </button>
      </div>
    </div>
  );
}
