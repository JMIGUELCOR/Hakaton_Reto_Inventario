import { useEffect, useRef, useState } from "react";
import { SessionContext, useSessionReducer } from "./state/session";
import { useRealtimeSession } from "./state/realtimeSession";
import { PinLogin } from "./screens/PinLogin";
import { WarehousePick } from "./screens/WarehousePick";
import { ProductPick } from "./screens/ProductPick";
import { QuantityStep } from "./screens/QuantityStep";
import { UnitStep } from "./screens/UnitStep";
import { ConfirmStep } from "./screens/ConfirmStep";

/**
 * Router de pantallas por `step`. Cada pantalla presenta exactamente una
 * decisión (Principio IV de la constitución): no hay rutas paralelas ni
 * navegación libre, solo el avance/retroceso lineal del flujo de conteo.
 */
export function App() {
  const [state, dispatch] = useSessionReducer();
  const [aviso, setAviso] = useState<string | null>(null);

  return (
    <SessionContext.Provider value={{ state, dispatch }}>
      <div className="rotate-hint">📱 Gira la tablet en horizontal para una mejor experiencia</div>
      <RealtimeBanner aviso={aviso} setAviso={setAviso} />
      {state.step === "pin" && <PinLogin />}
      {state.step === "warehouse" && <WarehousePick />}
      {state.step === "product" && <ProductPick />}
      {state.step === "quantity" && <QuantityStep />}
      {state.step === "unit" && <UnitStep />}
      {state.step === "confirm" && <ConfirmStep />}
    </SessionContext.Provider>
  );
}

/** Notificación breve cuando otro operario registra/actualiza en la misma bodega (FR-016/FR-017). */
function RealtimeBanner({ aviso, setAviso }: { aviso: string | null; setAviso: (v: string | null) => void }) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useRealtimeSession((mensaje) => {
    setAviso(mensaje);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setAviso(null), 4000);
  });

  // Limpia el temporizador pendiente al desmontar para no fijar estado sobre
  // un componente ya desmontado.
  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  if (!aviso) return null;
  return (
    <div
      style={{
        position: "fixed",
        top: 12,
        left: "50%",
        transform: "translateX(-50%)",
        background: "var(--color-primary)",
        padding: "10px 20px",
        borderRadius: 999,
        zIndex: 100,
        fontSize: "0.95rem",
      }}
    >
      🔄 {aviso}
    </div>
  );
}
