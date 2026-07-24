import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import { createServer } from "node:http";
import { config } from "./config.js";
import { getDb } from "./db/index.js";
import { ApiError, errorBody } from "./api/errors.js";
import { authRouter } from "./api/auth.js";
import { warehousesRouter } from "./api/warehouses.js";
import { countsRouter } from "./api/counts.js";
import { exportRouter } from "./api/export.js";
import { initRealtime } from "./realtime/session.js";

export function createApp() {
  getDb(); // asegura que el schema exista antes de aceptar tráfico

  const app = express();

  // Reduce fingerprinting: no anunciar que el backend es Express.
  app.disable("x-powered-by");

  // `trust proxy` según la topología real (TRUST_PROXY): número de saltos de
  // proxy, o false si el servidor está expuesto directo. Importa porque el
  // rate limiting del login se agrupa por `req.ip`: confiar ciegamente en
  // X-Forwarded-For permitiría a un atacante rotar la IP y saltarse el límite.
  app.set("trust proxy", config.trustProxy);

  // Cabeceras de seguridad. La CSP por defecto de helmet asume que el mismo
  // servidor sirve el HTML; aquí solo se sirve una API JSON (el frontend lo
  // sirve Vite/su propio host), así que se desactiva la CSP para no romper el
  // dev server y se conservan el resto de cabeceras (nosniff, frameguard,
  // referrer-policy, etc.).
  app.use(helmet({ contentSecurityPolicy: false }));

  app.use(cors({ origin: config.corsOrigin }));

  // Límite explícito de tamaño de cuerpo: los payloads de esta API son
  // pequeños (un registro de conteo), no hay subida de archivos.
  app.use(express.json({ limit: "64kb" }));

  app.get("/api/health", (_req, res) => res.json({ ok: true }));

  app.use("/api/auth", authRouter);
  app.use("/api", warehousesRouter);
  app.use("/api", countsRouter);
  app.use("/api", exportRouter);

  // 404 para rutas /api no reconocidas
  app.use("/api", (_req, res) => {
    res.status(404).json(errorBody("NO_ENCONTRADO", "Recurso no encontrado."));
  });

  // Manejador de errores centralizado — todo error de dominio pasa por ApiError
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ApiError) {
      return res.status(err.status).json(errorBody(err.code, err.message));
    }
    console.error(err);
    return res.status(500).json(errorBody("ERROR_INTERNO", "Error interno del servidor."));
  });

  return app;
}

function main() {
  const app = createApp();
  const httpServer = createServer(app);

  // Timeouts explícitos: limitan la exposición a conexiones lentas que
  // retienen sockets (Slowloris). `headersTimeout` debe ser mayor que
  // `requestTimeout` para que Node cierre primero la petición incompleta.
  httpServer.requestTimeout = 30_000;
  httpServer.headersTimeout = 35_000;
  httpServer.keepAliveTimeout = 65_000;

  // Un socket con error no debe tumbar el proceso.
  httpServer.on("clientError", (_err, socket) => {
    if (!socket.destroyed) socket.destroy();
  });

  initRealtime(httpServer);

  httpServer.listen(config.port, () => {
    console.log(`Backend escuchando en http://localhost:${config.port}`);
  });
}

// Solo arrancar el servidor si este archivo se ejecuta directamente (no al
// importarlo desde tests).
if (process.argv[1] && process.argv[1].endsWith("server.ts")) {
  main();
}
