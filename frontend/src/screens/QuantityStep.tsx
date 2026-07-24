import { NumericKeypad } from "../components/NumericKeypad";
import { BigButton } from "../components/BigButton";
import { VoiceCapture } from "../components/VoiceCapture";
import { TopBar } from "../components/TopBar";
import { useSession } from "../state/session";

/**
 * Paso 3: cantidad (FR-005) — botones +/- y teclado numérico, acepta
 * decimales. Incluye la doble captura por voz (US5): el operario puede
 * decir la cantidad en voz alta como verificación adicional, sin que sea
 * obligatorio (Principio III: la tablet es siempre la fuente de verdad).
 */
export function QuantityStep() {
  const { state, dispatch } = useSession();
  const cantidadNum = parseFloat(state.cantidad || "0") || 0;

  function setCantidad(value: string) {
    dispatch({ type: "SET_CANTIDAD", cantidad: value });
  }

  function step(delta: number) {
    const next = Math.max(0, cantidadNum + delta);
    setCantidad(String(Number.isInteger(next) ? next : Math.round(next * 100) / 100));
  }

  // Solo se puede continuar con un número válido (incluye 0 = "sin
  // existencias"). Rechaza "" y "." (que darían NaN → 400 en el backend).
  const puedeContinuar = /^\d+(\.\d+)?$/.test(state.cantidad);

  return (
    <div className="screen">
      <TopBar onBack={() => dispatch({ type: "GO_BACK" })} />
      <h1 className="screen-title">{state.producto!.nombre}</h1>
      <p className="screen-subtitle">¿Cuánto contaste?</p>

      <div className="stepper-row">
        <button type="button" className="stepper-btn" onClick={() => step(-1)} aria-label="Restar">
          −
        </button>
        <div className="keypad-display">{state.cantidad || "0"}</div>
        <button type="button" className="stepper-btn" onClick={() => step(1)} aria-label="Sumar">
          +
        </button>
      </div>

      <NumericKeypad value={state.cantidad} onChange={setCantidad} allowDecimal maxLength={6} />

      <VoiceCapture onTranscript={(t) => dispatch({ type: "SET_VOZ_TRANSCRIPT", transcript: t })} />

      <BigButton
        variant="success"
        disabled={!puedeContinuar}
        onClick={() => dispatch({ type: "GO_TO_UNIT" })}
      >
        Continuar
      </BigButton>
    </div>
  );
}
