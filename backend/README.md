# Backend — Captura de Inventario Guiada

API REST + Socket.IO + SQLite. Ver [`specs/001-captura-inventario-guiada/`](../specs/001-captura-inventario-guiada/) para el spec, plan y contratos completos.

## Setup

```bash
npm install
cp .env.example .env
npm run seed   # siembra data/inventario.db desde contexto/BODEGAS Y STOCK.xlsx
```

## Desarrollo

```bash
npm run dev     # servidor con recarga en caliente, http://localhost:3000
npm test        # tests de dominio (Vitest) — catálogo, unidades, anomalías, duplicados, voz
npm run build   # compila a dist/
```

## Variables de entorno (`.env`)

Ver [`.env.example`](.env.example): `PORT`, `ANOMALY_THRESHOLD`, `MIN_MUESTRAS`, `JWT_SECRET`,
`DB_PATH`, `SEED_XLSX_PATH`.

## Estructura

- `src/db/` — schema SQL, conexión, script de siembra desde el Excel.
- `src/domain/` — las 4 funciones de IA de la constitución (catálogo, unidades, anomalías,
  duplicados) + doble captura por voz, como módulos puros y testeados.
- `src/api/` — rutas Express (auth, bodegas/productos, conteo, export).
- `src/realtime/` — sincronización de sesión de conteo por bodega (Socket.IO).

## Operarios de demo

El seed crea 4 operarios de ejemplo con PIN conocido: Ana Torres (1234), Carlos Ruiz (2345),
Beatriz López (3456), Diego Martínez (4567).
