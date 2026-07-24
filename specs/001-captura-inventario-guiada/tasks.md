---
description: "Task list for Captura de Inventario Guiada en 5 Pasos"
---

# Tasks: Captura de Inventario Guiada en 5 Pasos

**Input**: Design documents from `specs/001-captura-inventario-guiada/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Incluidos SOLO para la lógica de dominio crítica (las 4 funciones de IA +
cotejo de voz), conforme al Principio VI de la constitución (testing acotado a lo crítico).
No hay tests de UI.

**Organización**: por historia de usuario (US1–US5), para implementación y prueba
independiente. Stack: TypeScript · backend Node+Express+Socket.IO+SQLite · frontend
React+Vite. Ver [plan.md](./plan.md).

## Convenciones de rutas

- Backend: `backend/src/...`, tests en `backend/tests/...`
- Frontend: `frontend/src/...`
- Datos: `data/` (SQLite generada por seed desde `contexto/BODEGAS Y STOCK.xlsx`)

---

## Phase 1: Setup (infraestructura compartida)

**Propósito**: inicializar el monorepo y las herramientas.

- [x] T001 Crear la estructura del monorepo (`backend/`, `frontend/`, `data/`) según plan.md
- [x] T002 Inicializar backend: `backend/package.json` con TypeScript, Express, Socket.IO, better-sqlite3, xlsx, vitest, tsx; `backend/tsconfig.json`
- [x] T003 [P] Inicializar frontend: `frontend/` con React 18 + Vite + TypeScript (`frontend/package.json`, `frontend/vite.config.ts`, `frontend/tsconfig.json`)
- [x] T004 [P] Configurar ESLint + Prettier en `backend/` y `frontend/` (`.eslintrc`, `.prettierrc`)
- [x] T005 [P] Añadir `.env.example` y carga de config en `backend/src/config.ts` (PORT, ANOMALY_THRESHOLD=0.5, MIN_MUESTRAS, JWT_SECRET)
- [x] T006 [P] Copiar/referenciar `contexto/BODEGAS Y STOCK.xlsx` como fuente de seed en `data/` y documentar en `backend/package.json` el script `seed`

**Checkpoint**: proyectos backend y frontend arrancan vacíos.

---

## Phase 2: Foundational (prerequisitos bloqueantes)

**Propósito**: base que TODAS las historias necesitan. Sin esto, ninguna US puede empezar.

**⚠️ CRÍTICO**: completar antes de cualquier historia de usuario.

- [x] T007 Crear `backend/src/db/schema.sql` con todas las tablas de data-model.md (bodega, producto, unidad_por_producto, historico_existencias, operario, sesion_conteo, registro_conteo)
- [x] T008 Crear conexión SQLite en `backend/src/db/index.ts` (better-sqlite3) que aplica `schema.sql`
- [x] T009 [P] Utilidad de normalización de nombre en `backend/src/domain/normalize.ts` (trim, colapsar espacios, quitar `\xa0`/invisibles, mayúsculas) — base de la identidad de producto
- [x] T010 Script de seed `backend/src/db/seed.ts`: leer `BODEGAS Y STOCK.xlsx` (SheetJS), poblar bodega, producto (con `identidad` = Nr.Artículo | nombre normalizado, `unidad_base`), unidad_por_producto (derivar unidades permitidas), historico_existencias (rango habitual desde `SD`, `origen='seed-xlsx'`, muestras suficientes)
- [x] T011 [P] Sembrar 3–5 operarios de ejemplo con PIN conocido en `backend/src/db/seed.ts` (tabla operario, `pin_hash`)
- [x] T012 Bootstrap del servidor Express en `backend/src/server.ts` + middleware de errores con formato `{ error: { code, message } }`
- [x] T013 Middleware de auth (verificar token de sesión) en `backend/src/api/_auth-middleware.ts` (protege endpoints salvo login)
- [x] T014 Bootstrap de Socket.IO en `backend/src/realtime/session.ts` con verificación de token en el handshake (rooms `session:{bodegaId}` — solo el scaffold; los eventos van en US4)
- [x] T015 [P] Shell del frontend en `frontend/src/App.tsx` + router de pantallas (una pantalla = una decisión) + `frontend/src/state/session.ts` (estado de sesión de conteo)
- [x] T016 [P] Cliente REST en `frontend/src/api/client.ts` y cliente Socket.IO en `frontend/src/state/socket.ts`
- [x] T017 [P] Componentes base táctiles en `frontend/src/components/`: `Card.tsx`, `BigButton.tsx`, `NumericKeypad.tsx`, `AlertModal.tsx` (estilo Kahoot, targets grandes, landscape)

**Checkpoint**: base lista — las historias pueden empezar.

---

## Phase 3: User Story 1 - Flujo guiado de 5 pasos (Priority: P1) 🎯 MVP

**Goal**: registrar un conteo de punta a punta (PIN → almacén → producto → cantidad →
unidad → confirmación) por selección visual, sin escribir texto, y persistir el registro.

**Independent Test**: seleccionar almacén, producto, cantidad y unidad, confirmar "Sí", y
verificar que el registro queda guardado con los 4 datos correctos (V1 del quickstart).

### Dominio y tests (US1)

- [x] T018 [P] [US1] `backend/src/domain/catalog.ts`: validar que un producto existe en la bodega por `identidad` (función de IA #1) + resolución por código de barras
- [x] T019 [P] [US1] Test Vitest de catálogo en `backend/tests/domain/catalog.test.ts` (existe / no existe / por nombre normalizado sin ID)
- [x] T020 [P] [US1] `backend/src/domain/summary.ts`: resumen en lenguaje natural por plantilla ("Vas a registrar {cantidad} {unidad} de {producto}") con pluralización simple
- [x] T021 [P] [US1] `backend/src/domain/convert.ts`: `cantidad_base = cantidad × factor_a_base` (para persistir y sumar)

### Backend (US1)

- [x] T022 [US1] `backend/src/api/auth.ts`: `POST /api/auth/login` (PIN → operario + token); mensaje genérico si el PIN no coincide (FR-019)
- [x] T023 [P] [US1] `backend/src/api/warehouses.ts`: `GET /api/bodegas` (tarjetas del paso 1)
- [x] T024 [US1] `backend/src/api/warehouses.ts`: `GET /api/bodegas/{id}/productos` priorizado por `frecuencia` con paginación por cursor (FR-002/FR-004)
- [x] T025 [US1] `backend/src/api/warehouses.ts`: `GET /api/bodegas/{id}/productos/por-codigo/{codigo}` (FR-004a; 404 → navegación visual)
- [x] T026 [P] [US1] `backend/src/api/warehouses.ts`: `GET /api/productos/{id}/unidades` (unidades permitidas del producto)
- [x] T027 [US1] `backend/src/api/counts.ts`: `POST /api/sesiones/{bodegaId}/validar` (crea/halla sesión activa, devuelve `resumen` de summary.ts; alertas base vacías — se enriquecen en US2–US5)
- [x] T028 [US1] `backend/src/api/counts.ts`: `POST /api/sesiones/{bodegaId}/confirmar` (persiste registro_conteo con operario_id, cantidad_base; solo tras "Sí" — FR-013)
- [x] T029 [P] [US1] `backend/src/api/export.ts`: `GET /api/bodegas/{id}/export?formato=csv|json` (formato Oracle: Nr.Articulo, cantidad, unidad + metadatos — FR-015)

### Frontend (US1)

- [x] T030 [P] [US1] `frontend/src/screens/PinLogin.tsx` (teclado numérico, login por PIN, alerta en PIN inválido)
- [x] T031 [P] [US1] `frontend/src/screens/WarehousePick.tsx` (tarjetas de bodega)
- [x] T032 [US1] `frontend/src/components/BarcodeScanner.tsx` (@zxing/browser + fallback) usado por ProductPick
- [x] T033 [US1] `frontend/src/screens/ProductPick.tsx` (lista priorizada + escaneo + exploración por tarjetas)
- [x] T034 [P] [US1] `frontend/src/screens/QuantityStep.tsx` (+/- y NumericKeypad, acepta decimales)
- [x] T035 [P] [US1] `frontend/src/screens/UnitStep.tsx` (íconos de unidad; en US1 muestra las devueltas por `/unidades`)
- [x] T036 [US1] `frontend/src/screens/ConfirmStep.tsx` (resumen NL + botones grandes Sí/No; "No" permite corregir sin reiniciar — FR-009)
- [x] T037 [US1] Cablear el flujo completo en `frontend/src/state/session.ts` + router (tras "Sí" vuelve a ProductPick para seguir contando — FR-014)

**Checkpoint**: US1 funcional y demostrable de forma independiente (MVP). 🎯

---

## Phase 4: User Story 2 - Rechazo de unidades no válidas (Priority: P1)

**Goal**: en el paso de unidad solo se ofrecen unidades válidas para el producto; una unidad
inválida se bloquea con alerta antes de guardar.

**Independent Test**: elegir un producto con unidades restringidas y verificar que solo se
listan las válidas; forzar una inválida y ver la alerta bloqueante (V2 del quickstart).

- [x] T038 [P] [US2] `backend/src/domain/units.ts`: unidades permitidas por producto y rechazo de inválidas (función de IA #2)
- [x] T039 [P] [US2] Test Vitest en `backend/tests/domain/units.test.ts` (unidad válida / inválida / producto sin unidades)
- [x] T040 [US2] Integrar `units.ts` en `POST /validar` (`backend/src/api/counts.ts`): alerta `UNIDAD_INVALIDA` bloqueante con precedencia máxima (FR-007)
- [x] T041 [US2] `frontend/src/screens/UnitStep.tsx`: ocultar unidades no válidas y bloquear avance con `AlertModal` si se intenta una inválida
- [x] T042 [US2] Edge case en UnitStep/validar: producto sin ninguna unidad válida → alerta clara, no permite continuar

**Checkpoint**: US1 + US2 funcionan; imposible guardar una combinación producto-unidad inválida.

---

## Phase 5: User Story 3 - Alerta por anomalía vs. histórico (Priority: P2)

**Goal**: alertar y pedir confirmación extra cuando la cantidad se desvía fuertemente del
histórico (con ≥ 6 meses de datos); omitir si no hay histórico suficiente.

**Independent Test**: producto con histórico ~9; cantidad normal no alerta, 90 sí (V3).

- [x] T043 [P] [US3] `backend/src/domain/anomaly.ts`: comparar cantidad_base vs. `valor_habitual`, umbral ±50%/orden de magnitud, solo si `muestras ≥ MIN_MUESTRAS` (función de IA #3, FR-010/FR-011)
- [x] T044 [P] [US3] Test Vitest en `backend/tests/domain/anomaly.test.ts` (dentro de rango / atípico / histórico insuficiente / activación a los 6 meses)
- [x] T045 [US3] Integrar `anomaly.ts` en `POST /validar` (`backend/src/api/counts.ts`): alerta `ANOMALIA` (requiere confirmación extra, no bloqueante)
- [x] T046 [US3] `frontend/src/screens/ConfirmStep.tsx`: mostrar alerta de anomalía con valor habitual y exigir confirmación explícita adicional antes de guardar

**Checkpoint**: US1–US3 funcionan; la "validación doble" por histórico opera.

---

## Phase 6: User Story 4 - Detección de duplicados en sesión (Priority: P2)

**Goal**: detectar producto ya registrado en la sesión (incluso con otra unidad) y preguntar
reemplazar/sumar, considerando registros de todas las tablets de la bodega.

**Independent Test**: registrar un producto, volver a seleccionarlo (incl. "1 Caja" luego
"3 Unidad") y ver la pregunta reemplazar/sumar con conversión a unidad base (V4).

- [x] T047 [P] [US4] `backend/src/domain/duplicates.ts`: detectar `(sesion_id, producto_id)` existente y calcular acumulado en unidad base (función de IA #4, FR-012)
- [x] T048 [P] [US4] Test Vitest en `backend/tests/domain/duplicates.test.ts` (mismo producto / distinta unidad sumada a base / reemplazar)
- [x] T049 [US4] Integrar `duplicates.ts` en `POST /validar` y `POST /confirmar` (`backend/src/api/counts.ts`): alerta `DUPLICADO` con opciones; 409 `DUPLICADO_SIN_RESOLUCION` si falta `resolucion`
- [x] T050 [US4] Eventos realtime en `backend/src/realtime/session.ts`: `session:join`/`session:leave` (ack con registros actuales) y emisión `registro:nuevo`/`registro:actualizado` a la room de la bodega (FR-016/FR-017)
- [x] T051 [US4] `frontend/src/state/socket.ts`: unirse a `session:{bodegaId}` y actualizar la sesión local al recibir `registro:nuevo`/`registro:actualizado`
- [x] T052 [US4] `frontend/src/components/DuplicateModal.tsx` + integración en ConfirmStep (reemplazar/sumar)

**Checkpoint**: US1–US4; duplicados detectados incluso entre tablets de la misma bodega.

---

## Phase 7: User Story 5 - Doble captura cruzada por voz (Priority: P2)

**Goal**: el operario dice la cantidad en voz alta; el sistema la coteja con lo digitado y
alerta ante discrepancia; degrada elegante si la voz no está disponible.

**Independent Test**: decir un valor igual (no alerta) y distinto (alerta bloqueante); sin
micrófono el flujo sigue solo con la tablet (V5b).

- [x] T053 [P] [US5] `backend/src/domain/voice-match.ts` + parser de números en español ("nueve"→9, "noventa"→90) y comparación con la cantidad de tablet
- [x] T054 [P] [US5] Test Vitest en `backend/tests/domain/voice-match.test.ts` (coincide / difiere / baja confianza no alerta / parser es→número)
- [x] T055 [US5] `frontend/src/components/VoiceCapture.tsx`: Web Speech API (`SpeechRecognition`, lang es), captura opcional con degradación elegante (FR-023)
- [x] T056 [US5] Integrar VoiceCapture en `frontend/src/screens/QuantityStep.tsx` (captura paralela a la digitación)
- [x] T057 [US5] Integrar cotejo en `POST /validar` (`backend/src/api/counts.ts`): alerta `DISCREPANCIA_VOZ` bloqueante con precedencia tras UNIDAD_INVALIDA (FR-022/FR-024)
- [x] T058 [US5] `frontend/src/screens/ConfirmStep.tsx`: UI de resolución de discrepancia (usar_voz/usar_tablet) — no guarda sin resolver
- [x] T059 [US5] Persistir `voz_valor`/`voz_coincidio` en `registro_conteo` al confirmar (`backend/src/api/counts.ts`, trazabilidad)

**Checkpoint**: US1–US5; los 5 pasos con doble captura por voz.

---

## Phase 8: Polish & Cross-Cutting

**Propósito**: robustez y validación final (afecta a varias historias).

- [x] T060 [P] Validar concurrencia entre dos tablets en la misma bodega (escenario V6 del quickstart) y ajustar latencia de propagación (< 2 s)
- [x] T061 [P] Verificar el formato de export CSV/JSON contra lo que espera Oracle My Inventory (escenario V8)
- [x] T062 [P] Estilos táctiles finales (landscape, targets grandes, contraste) en `frontend/src/` para uso con guantes
- [x] T063 [P] `README` de ejecución en `backend/` y `frontend/` (scripts dev/seed/test) alineado con quickstart.md
- [x] T064 Recorrido completo de `quickstart.md` (V1–V8) como validación de aceptación end-to-end

---

## Dependencies & Execution Order

### Fases
- **Setup (P1)** → sin dependencias.
- **Foundational (P2)** → depende de Setup; **bloquea todas las historias**.
- **US1 (P3)** → depende de Foundational. Es el MVP.
- **US2 (P4)** → depende de US1 (extiende el paso de unidad y `/validar`).
- **US3 (P5)** → depende de US1 (extiende `/validar` y ConfirmStep).
- **US4 (P6)** → depende de US1; añade realtime.
- **US5 (P7)** → depende de US1 (extiende QuantityStep, `/validar`, ConfirmStep).
- **Polish (P8)** → depende de las historias que se hayan completado.

### Nota de independencia
US2–US5 son incrementos sobre el mismo flujo de captura de US1 (comparten `/validar` y
ConfirmStep). Son testeables de forma aislada, pero requieren US1 como base. No dependen
entre sí: US2, US3, US4 y US5 pueden desarrollarse en paralelo una vez US1 está lista.

### Dentro de cada historia
- Dominio (+ test) antes que su integración en API.
- API antes que su pantalla de frontend.
- Modelos/dominio marcados [P] pueden ir en paralelo (archivos distintos).

## Parallel Execution Examples

```text
# Setup en paralelo:
T003, T004, T005, T006

# Foundational en paralelo (tras T007/T008):
T009, T015, T016, T017   # (T011 [P] tras T010)

# US1 dominio en paralelo:
T018, T020, T021   # catalog, summary, convert (archivos distintos)

# US1 pantallas independientes en paralelo:
T030, T031, T034, T035

# Historias P2 en paralelo (tras US1): un dev por historia
Dev A: US3 (T043–T046)   Dev B: US4 (T047–T052)   Dev C: US5 (T053–T059)
```

## Implementation Strategy

### MVP primero (solo US1)
1. Setup → Foundational → US1.
2. **PARAR y VALIDAR**: recorrer V1 del quickstart; demostrar el flujo de 5 pasos.
3. Es un entregable demostrable por sí solo.

### Entrega incremental (orden recomendado para 5 días)
1. US1 (MVP, P1) → 2. US2 (P1, cierra "cero ambigüedad") → 3. US5 (voz, "captura más
   natural") → 4. US3 (anomalías) → 5. US4 (duplicados + realtime) → 6. Polish.
   > Nota: US4 (realtime multi-tablet) es lo de mayor riesgo/costo; dejarlo tarde para no
   > comprometer el MVP (Principio VI).

## Notes

- [P] = archivos distintos, sin dependencias entre sí.
- Cada tarea indica su ruta exacta.
- Tests solo en dominio (4 funciones + voz), no en UI (Principio VI).
- Confirmar que los tests de dominio pasan antes de cablear su integración.
- Commit por tarea o grupo lógico; parar en cada checkpoint para validar la historia.
