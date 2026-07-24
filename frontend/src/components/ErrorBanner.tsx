import { BigButton } from "./BigButton";

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
}

/** Muestra un error de red/servidor con opción de reintentar (Fix de manejo de errores en UI). */
export function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <div className="error-banner" role="alert" aria-live="assertive">
      <p>⚠️ {message}</p>
      {onRetry && (
        <BigButton variant="secondary" onClick={onRetry}>
          Reintentar
        </BigButton>
      )}
    </div>
  );
}
