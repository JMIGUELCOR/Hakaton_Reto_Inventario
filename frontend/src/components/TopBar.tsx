interface TopBarProps {
  /** Muestra el botón "atrás" si se provee un handler (Fix de navegación). */
  onBack?: () => void;
  operarioNombre?: string;
  /** Muestra el botón de cerrar sesión si se provee (Fix de logout / tablet compartida). */
  onLogout?: () => void;
}

/**
 * Barra superior común: botón atrás, nombre del operario activo y cerrar
 * sesión. Cerrar sesión evita que, en una tablet compartida entre turnos, el
 * siguiente operario registre a nombre del anterior (SC-009).
 */
export function TopBar({ onBack, operarioNombre, onLogout }: TopBarProps) {
  return (
    <div className="top-bar">
      {onBack ? (
        <button type="button" className="top-bar-btn" onClick={onBack} aria-label="Atrás">
          ← Atrás
        </button>
      ) : (
        <span />
      )}

      {operarioNombre && <span className="top-bar-user">👤 {operarioNombre}</span>}

      {onLogout ? (
        <button type="button" className="top-bar-btn" onClick={onLogout} aria-label="Cerrar sesión">
          Salir
        </button>
      ) : (
        <span />
      )}
    </div>
  );
}
