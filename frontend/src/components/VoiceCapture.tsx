import { useEffect, useRef, useState } from "react";

interface VoiceCaptureProps {
  onTranscript: (transcript: string) => void;
}

function getRecognitionCtor(): { new (): SpeechRecognition } | null {
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

/**
 * Doble captura por voz (FR-021/FR-023): el operario puede decir la
 * cantidad en voz alta como canal secundario de verificación, en paralelo a
 * la entrada táctil. Si el navegador no soporta reconocimiento de voz, o no
 * hay micrófono, el componente se oculta sin bloquear el flujo — la tablet
 * sigue siendo la fuente de verdad (Principio III de la constitución).
 */
export function VoiceCapture({ onTranscript }: VoiceCaptureProps) {
  const [soportado, setSoportado] = useState(true);
  const [escuchando, setEscuchando] = useState(false);
  const [ultimoTexto, setUltimoTexto] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setSoportado(false);
      return;
    }
    const recognition = new Ctor();
    recognition.lang = "es-CO";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[event.results.length - 1][0].transcript;
      setUltimoTexto(transcript);
      onTranscript(transcript);
    };
    recognition.onerror = () => setEscuchando(false);
    recognition.onend = () => setEscuchando(false);

    recognitionRef.current = recognition;

    return () => {
      recognition.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!soportado) return null;

  function toggle() {
    if (escuchando) {
      recognitionRef.current?.stop();
      setEscuchando(false);
    } else {
      setUltimoTexto(null);
      try {
        recognitionRef.current?.start();
        setEscuchando(true);
      } catch {
        setSoportado(false); // p. ej. sin permiso de micrófono
      }
    }
  }

  return (
    <div style={{ textAlign: "center" }} aria-live="polite">
      <button
        type="button"
        className="big-button secondary"
        onClick={toggle}
        style={escuchando ? { background: "var(--color-danger)" } : undefined}
      >
        {escuchando ? "🎙️ Escuchando… di la cantidad" : "🎤 Decir la cantidad en voz alta"}
      </button>
      {ultimoTexto && (
        <p className="muted" aria-live="polite">
          Escuché: "{ultimoTexto}"
        </p>
      )}
    </div>
  );
}
