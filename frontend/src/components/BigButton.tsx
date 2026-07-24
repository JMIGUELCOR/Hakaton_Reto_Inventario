import type { ReactNode } from "react";

interface BigButtonProps {
  children: ReactNode;
  onClick: () => void;
  variant?: "primary" | "success" | "danger" | "secondary";
  disabled?: boolean;
}

/** Botón grande táctil (Principio III: uso con guantes, en movimiento). */
export function BigButton({ children, onClick, variant = "primary", disabled }: BigButtonProps) {
  const cls = variant === "primary" ? "big-button" : `big-button ${variant}`;
  return (
    <button type="button" className={cls} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}
