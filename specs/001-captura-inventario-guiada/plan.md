# Implementation Plan: Captura de Inventario Guiada en 5 Pasos

**Branch**: `001-captura-inventario-guiada` | **Date**: 2026-07-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-captura-inventario-guiada/spec.md`

## Summary

Aplicación web para **tablet corporativa** que reemplaza el "papel + digitar" de la toma
física de inventario por un flujo guiado de selección visual (estilo Kahoot): login por PIN
→ almacén → producto → cantidad → unidad → confirmación en lenguaje natural. La capa de
validación (determinística) implementa las cuatro funciones de IA de la constitución:
validar catálogo, validar unidades permitidas, detectar anomalías contra histórico y
prevenir duplicados. El estado de la sesión de conteo se comparte en (cuasi) tiempo real
entre tablets que cuentan la misma bodega. Los datos de catálogo, unidades e histórico se
siembran desde `BODEGAS Y STOCK.xlsx`. La salida es un registro estructurado (almacén,
producto, cantidad, unidad, operario, timestamp) listo para exportar en el formato que
espera Oracle My Inventory — sin integración real con el ERP.

## Technical Context

**Language/Version**: TypeScript 5.x (Node.js 20 LTS en backend, ES2022 en navegador)

**Primary Dependencies**:
- Frontend: React 18 + Vite, UI de tarjetas/botones grandes táctiles (CSS propio, sin
  framework pesado). Escaneo de código de barras vía `@zxing/browser` (o `BarcodeDetector`
  nativa cuando exista). Doble captura por voz vía **Web Speech API** (`SpeechRecognition`)
  en el navegador, con degradación elegante si no está disponible.
- Backend: Node.js + Express (API REST) + Socket.IO (sincronización de sesión en tiempo
  real por bodega).
- Datos: SQLite vía `better-sqlite3` (embebido, cero servidor externo), sembrado desde el
  Excel con un script de seed que usa `xlsx` (SheetJS).

**Storage**: SQLite local (`data/inventario.db`), sembrado desde `BODEGAS Y STOCK.xlsx`.
Tablas: bodegas, productos, unidades_por_producto, historico_existencias, operarios,
registros_conteo, sesiones_conteo.

**Testing**: Vitest, acotado a la lógica de dominio crítica (validación de catálogo/unidad,
motor de anomalías, detección de duplicados y conversión a unidad base). Sin TDD estricto
ni cobertura exhaustiva, conforme al Principio VI.

**Target Platform**: Navegador moderno en tablet corporativa (landscape), con internet
disponible en bodega. No se exige modo offline para el MVP.

**Project Type**: Web application (frontend SPA + backend API con realtime).

**Performance Goals**: Cada paso del flujo responde en < 200 ms percibidos; un registro
completo (5 pasos) se completa en < 20 s (SC-001). Propagación de estado de sesión entre
tablets de la misma bodega en < 2 s (cuasi real).

**Constraints**:
- Cero escritura de texto libre en el flujo principal (Principio III); solo tarjetas,
  botones grandes, teclado numérico, escaneo y voz (canal secundario de verificación).
- La voz es doble captura cruzada, no canal único: la tablet es la fuente de verdad y el
  flujo debe funcionar completo aunque la voz falle (FR-023).
- La IA nunca persiste sin confirmación "Sí" explícita (Principio II / FR-013).
- Una sola decisión por pantalla (Principio IV).
- La función de anomalías requiere ≥ 6 meses de histórico por producto/bodega (FR-011); en
  el MVP se precarga histórico simulado desde el Excel.

**Scale/Scope**: ~48 bodegas, ~1.405 referencias de producto, 4 unidades base
(Unidad, Kilogram, Liter, Portion). Concurrencia esperada en demo: pocas tablets por bodega.

## Constitution Check

*GATE: Debe pasar antes de Phase 0. Re-evaluado tras Phase 1.*

Constitución vigente: **v1.2.0**.

| Principio | ¿Cómo lo cumple el plan? | Estado |
|-----------|--------------------------|--------|
| I. Carga cognitiva cero | Flujo de una decisión por pantalla, tarjetas grandes; sin recordar códigos ni escribir nombres. | ✅ PASS |
| II. La IA asiste, no decide | Toda validación/alerta se presenta como pregunta; persistencia solo tras "Sí" (FR-013). La discrepancia de voz nunca se guarda sin resolver (FR-024). | ✅ PASS |
| III. Selección visual, cero escritura | UI de tarjetas + teclado numérico + escaneo; sin campos de texto libre. La voz es canal secundario de doble captura (no único), con degradación elegante. | ✅ PASS |
| IV. Una decisión por pantalla | Cada ruta del frontend expone una sola decisión (PIN, almacén, producto, cantidad, unidad, confirmación). | ✅ PASS |
| V. Alcance acotado de la IA (4 funciones) | La lógica se limita a: validar catálogo, validar unidades, anomalías, duplicados. La voz es modalidad de entrada (como el escaneo) y el cotejo voz-vs-tablet es la "validación doble" determinística del Principio II, no una 5ª función. | ✅ PASS |
| VI. Ritmo de hackathon (demo en 5 días) | Stack simple y directo; SQLite embebido; sin integración real con ERP; histórico simulado desde Excel. | ⚠️ RIESGO — ver Complexity Tracking |

**Gate**: PASS con desviaciones anotadas (concurrencia realtime + login por PIN amplían el
alcance respecto al flujo base). Ver *Complexity Tracking*.

## Project Structure

### Documentation (this feature)

```text
specs/001-captura-inventario-guiada/
├── plan.md              # Este archivo (/speckit-plan)
├── research.md          # Phase 0 (/speckit-plan)
├── data-model.md        # Phase 1 (/speckit-plan)
├── quickstart.md        # Phase 1 (/speckit-plan)
├── contracts/           # Phase 1 (/speckit-plan)
│   ├── rest-api.md      # Endpoints REST (auth, catálogo, registros, export)
│   └── realtime-events.md # Eventos Socket.IO de sesión de conteo
└── tasks.md             # Phase 2 (/speckit-tasks — NO lo crea /speckit-plan)
```

### Source Code (repository root)

Aplicación web con frontend y backend separados en un monorepo simple. Ambos features
(001 y 002) comparten esta misma base de código: 001 aporta la fundación (auth, catálogo,
inventario, motor de validación, realtime) sobre la que 002 se construye.

```text
backend/
├── src/
│   ├── db/
│   │   ├── schema.sql            # Tablas SQLite
│   │   ├── seed.ts               # Siembra desde BODEGAS Y STOCK.xlsx
│   │   └── index.ts             # Conexión better-sqlite3
│   ├── domain/                   # Lógica de las 4 funciones de IA (determinística)
│   │   ├── catalog.ts           # Validar catálogo + identidad (ID / nombre normalizado)
│   │   ├── units.ts             # Unidades permitidas por producto
│   │   ├── anomaly.ts           # Detección de anomalías vs. histórico (umbral configurable)
│   │   ├── duplicates.ts        # Duplicados en sesión + conversión a unidad base
│   │   └── summary.ts           # Resumen en lenguaje natural (plantilla)
│   ├── api/                      # Rutas Express
│   │   ├── auth.ts              # Login por PIN
│   │   ├── warehouses.ts        # Bodegas + productos priorizados
│   │   ├── counts.ts           # Crear/validar/confirmar registros
│   │   └── export.ts           # Exportar formato Oracle My Inventory
│   ├── realtime/
│   │   └── session.ts          # Socket.IO: estado de sesión por bodega
│   └── server.ts
└── tests/
    └── domain/                   # Vitest: catalog, units, anomaly, duplicates

frontend/
├── src/
│   ├── screens/                  # Una pantalla = una decisión (Principio IV)
│   │   ├── PinLogin.tsx
│   │   ├── WarehousePick.tsx
│   │   ├── ProductPick.tsx       # Lista priorizada + escaneo + exploración
│   │   ├── QuantityStep.tsx      # +/- y teclado numérico + doble captura por voz
│   │   ├── UnitStep.tsx          # Íconos de unidad restringidos
│   │   └── ConfirmStep.tsx       # Resumen NL + Sí/No + alertas (incl. discrepancia de voz)
│   ├── components/               # Card, BigButton, NumericKeypad, BarcodeScanner, VoiceCapture, AlertModal
│   ├── state/                    # Sesión de conteo + cliente Socket.IO
│   └── api/                      # Cliente REST
└── tests/

data/
└── BODEGAS Y STOCK.xlsx          # Fuente de siembra (referencia a contexto/)
```

**Structure Decision**: Web app con `backend/` (Express + Socket.IO + SQLite) y `frontend/`
(React + Vite) en la raíz del repo. La lógica de las cuatro funciones vive en
`backend/src/domain/` como módulos puros y testeables — esto mantiene el Principio V
(alcance acotado) explícito en la estructura y facilita que 002 reutilice `catalog.ts`,
`units.ts` y `anomaly.ts`.

## Complexity Tracking

> Desviaciones respecto al flujo mínimo, justificadas.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|--------------------------------------|
| Sincronización en tiempo real entre tablets (Socket.IO) | FR-016/FR-017: varios operarios cuentan la misma bodega a la vez; los duplicados/anomalías deben ver todos los registros. | Sesión solo local por tablet: incumpliría FR-017 y permitiría duplicados silenciosos entre operarios. Se acota a broadcast de estado por bodega (no CRDT ni offline-first). |
| Login por PIN (auth) | FR-018–FR-020: trazabilidad y prevención de fraude (que un operario registre a nombre de otro). | Sin auth / selección de nombre: permitiría suplantación; el usuario lo rechazó explícitamente en clarify. Se acota a PIN simple (sin bloqueo por intentos ni hashing robusto en MVP). |
| Histórico de 6 meses para anomalías | FR-011: la función solo opera con histórico suficiente. | Esperar datos reales: imposible en 5 días. Se simula el histórico desde `BODEGAS Y STOCK.xlsx` como atajo de datos MVP, documentado en el spec. |
| Doble captura por voz (Web Speech API) | US5/FR-021–FR-024: "validación doble" con dos canales independientes; ataca el error "9 → 90" y cubre el criterio "captura más natural". | Solo tablet: pierde el canal de voz que el usuario pidió y que el `Solucion_borrador.docx` describe. Se acota: voz opcional, solo cotea la cantidad, degradación elegante; la tablet es la fuente de verdad, así que el MVP no depende de la precisión del reconocimiento. |
