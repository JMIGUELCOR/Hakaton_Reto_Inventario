import { useState } from "react";
import { NumericKeypad } from "../components/NumericKeypad";
import { api, setToken } from "../api/client";
import { ApiClientError } from "../api/types";
import { useSession } from "../state/session";

const PIN_LENGTH = 4;

/** Paso 0: login por PIN (FR-018/FR-019, US1 escenario 1). */
export function PinLogin() {
  const { dispatch } = useSession();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(value: string) {
    setLoading(true);
    setError(null);
    try {
      const { token, operario } = await api.login(value);
      setToken(token);
      dispatch({ type: "LOGIN_SUCCESS", token, operario });
    } catch (e) {
      const message = e instanceof ApiClientError ? e.message : "No se pudo conectar. Intenta de nuevo.";
      setError(message);
      setPin("");
    } finally {
      setLoading(false);
    }
  }

  function handleChange(value: string) {
    if (loading) return;
    setError(null);
    setPin(value);
    if (value.length === PIN_LENGTH) {
      submit(value);
    }
  }

  return (
    <div className="screen">
      <h1 className="screen-title">Ingresa tu PIN</h1>
      <p className="screen-subtitle">Identifícate para empezar a contar</p>

      <div className="pin-dots">
        {Array.from({ length: PIN_LENGTH }).map((_, i) => (
          <span key={i} className={`pin-dot ${i < pin.length ? "filled" : ""}`} />
        ))}
      </div>

      {error && <p className="muted" style={{ color: "var(--color-danger)" }}>{error}</p>}
      {loading && <p className="muted">Verificando…</p>}

      <NumericKeypad value={pin} onChange={handleChange} maxLength={PIN_LENGTH} />
    </div>
  );
}
