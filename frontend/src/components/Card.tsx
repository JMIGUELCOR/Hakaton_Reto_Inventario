interface CardProps {
  label: string;
  icon?: string;
  onSelect: () => void;
  subtitle?: string;
  /** Marca visual opcional en la esquina (p. ej. ✓ para "ya contado"). */
  badge?: string;
}

/** Tarjeta grande de selección visual (Principio III/IV: cero escritura, una decisión por pantalla). */
export function Card({ label, icon, onSelect, subtitle, badge }: CardProps) {
  return (
    <button type="button" className="card" onClick={onSelect}>
      {badge && <span className="card-contado">{badge}</span>}
      {icon && <span className="card-icon">{icon}</span>}
      <span>{label}</span>
      {subtitle && <span className="muted">{subtitle}</span>}
    </button>
  );
}
