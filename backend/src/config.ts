import { config as loadEnv } from "dotenv";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

loadEnv();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, "..");

/** Valor placeholder del `.env.example`; nunca debe usarse como secreto real. */
const JWT_PLACEHOLDER = "change-me-in-production";

/**
 * Resuelve el secreto para firmar tokens. Si no hay uno propio configurado (o
 * quedó el placeholder del ejemplo), genera uno aleatorio en memoria y avisa,
 * en vez de caer en un secreto público del repo con el que cualquiera podría
 * forjar tokens. Consecuencia aceptada en demo: los tokens se invalidan al
 * reiniciar el servidor (los operarios simplemente vuelven a iniciar sesión).
 */
function resolveJwtSecret(): string {
  const fromEnv = process.env.JWT_SECRET;
  if (fromEnv && fromEnv !== JWT_PLACEHOLDER) {
    return fromEnv;
  }
  const generated = randomBytes(48).toString("hex");
  console.warn(
    "[config] JWT_SECRET no configurado (o es el placeholder). Se generó un secreto aleatorio " +
      "en memoria; los tokens se invalidarán al reiniciar. Configura JWT_SECRET en .env para producción.",
  );
  return generated;
}

/**
 * Orígenes permitidos para CORS. Por defecto "*" (cómodo para el demo en LAN,
 * sin credenciales de cookie: el token va en el header Authorization). Para un
 * despliegue real, se restringe con CORS_ORIGIN (uno o varios separados por
 * coma).
 */
function resolveCorsOrigin(): string | string[] {
  const raw = process.env.CORS_ORIGIN?.trim();
  if (!raw || raw === "*") return "*";
  return raw.split(",").map((o) => o.trim());
}

/**
 * Configuración de `trust proxy`. Por defecto `false` (servidor accedido
 * directo desde las tablets en la LAN de la bodega), que es lo seguro: `req.ip`
 * es la IP real de la conexión y no puede falsificarse con X-Forwarded-For.
 * Si se despliega detrás de un proxy/balanceador, se indica el número de saltos
 * de confianza (p. ej. TRUST_PROXY=1); nunca "true" a ciegas.
 */
function resolveTrustProxy(): number | boolean {
  const raw = process.env.TRUST_PROXY?.trim();
  if (!raw) return false;
  const hops = Number(raw);
  return Number.isInteger(hops) && hops >= 0 ? hops : false;
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  anomalyThreshold: Number(process.env.ANOMALY_THRESHOLD ?? 0.5),
  minMuestras: Number(process.env.MIN_MUESTRAS ?? 6),
  jwtSecret: resolveJwtSecret(),
  corsOrigin: resolveCorsOrigin(),
  trustProxy: resolveTrustProxy(),
  dbPath: path.resolve(backendRoot, process.env.DB_PATH ?? "../data/inventario.db"),
  seedXlsxPath: path.resolve(
    backendRoot,
    process.env.SEED_XLSX_PATH ?? "../contexto/BODEGAS Y STOCK.xlsx",
  ),
};
