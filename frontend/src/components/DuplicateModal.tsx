import { AlertModal } from "./AlertModal";
import type { Alerta } from "../api/types";

interface DuplicateModalProps {
  alerta: Alerta;
  onResolve: (resolucion: "reemplazar" | "sumar") => void;
}

/**
 * Modal de duplicado (FR-012): el producto ya fue registrado en la sesión
 * activa (incluso desde otra tablet — FR-017); el operario elige reemplazar
 * o sumar, nunca se crea un segundo registro silencioso.
 */
export function DuplicateModal({ alerta, onResolve }: DuplicateModalProps) {
  return (
    <AlertModal
      title="Este producto ya fue contado"
      message={alerta.mensaje}
      variant="warning"
      options={[
        { label: "Reemplazar", value: "reemplazar", variant: "secondary" },
        { label: "Sumar", value: "sumar", variant: "success" },
      ]}
      onChoose={(value) => onResolve(value as "reemplazar" | "sumar")}
    />
  );
}
