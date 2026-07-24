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

    return () => {
      cancelled = true;
      controls?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="modal-overlay">
      <div className="modal-box">
        <p className="modal-title">Escanea el código de barras</p>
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
