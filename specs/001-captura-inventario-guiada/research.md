# Phase 0 Research: Captura de Inventario Guiada

Decisiones técnicas tomadas para resolver los "NEEDS CLARIFICATION" del Technical Context.
Todas se optimizan para una demo funcional en 5 días (Principio VI).

## 1. Arquitectura general (frontend/backend vs. fullstack)

- **Decision**: Frontend SPA (React + Vite) + backend separado (Node + Express + Socket.IO),
  monorepo con carpetas `frontend/` y `backend/`.
- **Rationale**: El requisito de sesión compartida en tiempo real entre tablets (FR-017)
  necesita un servidor con estado/eventos; un backend Node con Socket.IO es la forma más
  directa y conocida. Separar frontend y backend permite que el frontend táctil evolucione
  sin acoplarse al servidor.
- **Alternatives considered**:
  - Next.js fullstack: los WebSockets no encajan bien con su modelo serverless; añade
    complejidad de configuración sin beneficio para el demo.
  - Solo frontend + BaaS (Supabase/Firebase realtime): rápido, pero introduce cuenta y
    dependencia externa; el equipo pierde control del motor de validación. Rechazado por el
    Principio VI (evitar integraciones externas no evaluadas).

## 2. Persistencia y siembra desde el Excel

- **Decision**: SQLite embebido vía `better-sqlite3`, sembrado por un script `seed.ts` que
  lee `BODEGAS Y STOCK.xlsx` con SheetJS (`xlsx`).
- **Rationale**: Cero servidor de base de datos que administrar; el archivo `.db` viaja con
  el repo. `better-sqlite3` es síncrono y simple para lógica de dominio. El Excel es la
  fuente real del reto, así que sembrar desde él da un demo creíble.
- **Estructura del Excel** (de `contexto/CONTEXTO_PROYECTO.md`):
  - Hoja de bodegas: `BODEGAS DISPONIBLES` (~48, con nombres duplicados a normalizar).
  - 8 hojas de stock (~1.405 refs). Columnas por registro: `CANTIDAD` (correlativo),
    `Nr.Artículo` (ID, puede faltar), `Artículo` (nombre), `Unidad`, `SD` (stock disponible).
  - Unidades presentes: `Unidad`, `Kilogram`, `Liter`, `Portion`.
  - Negativos en `SD` = faltantes reales (no errores). Decimales frecuentes en AYB.
- **Alternatives considered**: Postgres (sobra para un demo local); JSON plano (pierde
  consultas por bodega/producto y joins de unidades/histórico).

## 3. Identidad de producto (ID vs. nombre)

- **Decision**: Clave de identidad = `Nr.Artículo` cuando existe; si falta, `nombre
  normalizado` (trim, colapsar espacios, quitar `\xa0` y caracteres invisibles, mayúsculas
  consistentes). Se guarda una columna `identidad` calculada en el seed.
- **Rationale**: Cientos de artículos sin ID (spec Clarifications). La normalización de
  nombre es necesaria para el matching por los problemas de datos documentados (espacios
  invisibles, duplicados, mayúsculas).
- **Alternatives considered**: solo ID (deja fuera cientos de productos); solo nombre
  (ignora el ID inequívoco cuando existe).

## 4. Priorización de productos por frecuencia (FR-002)

- **Decision**: Ordenar la lista de productos de una bodega por frecuencia histórica de
  conteo (columna derivada `frecuencia`), desc.; si no hay histórico, orden alfabético.
- **Rationale**: Cumple FR-002 con una consulta simple. En el MVP la "frecuencia" se puede
  sembrar/simular desde el Excel (p. ej. presencia y magnitud del stock) o incrementar en
  vivo a medida que se registran conteos.
- **Alternatives considered**: ML/ranking aprendido — fuera de alcance (Principio V/VI).

## 5. Motor de anomalías (FR-010/FR-011)

- **Decision**: Regla determinística. Para cada producto/bodega con histórico suficiente
  (≥ 6 meses, simulado en MVP), se calcula un valor habitual (mediana/promedio del rango) y
  se marca anomalía si la cantidad ingresada difiere > ±50 % o cambia de orden de magnitud.
  Umbral en configuración (`ANOMALY_THRESHOLD`), calibrable sin tocar la lógica.
- **Rationale**: Es una de las 4 funciones acotadas; una regla simple y explicable cumple el
  ejemplo "9 → 90" / "20 kg → 200 kg" sin depender de un modelo entrenado.
- **MVP data shortcut**: El histórico base por producto/bodega se precarga desde el `SD` del
  Excel (rango habitual derivado), tratándolo como si los 6 meses ya estuvieran cumplidos.
- **Alternatives considered**: desviación estándar/z-score (requiere serie temporal real,
  inexistente en MVP); LLM (innecesario, no determinístico).

## 6. Resumen en lenguaje natural (FR-008)

- **Decision**: Plantilla determinística en `summary.ts`:
  `"Vas a registrar {cantidad} {unidad_plural} de {producto}"`, con pluralización simple
  en español. Sin LLM en el camino crítico. El mismo texto se puede leer en voz alta con
  `SpeechSynthesis` (TTS) en el paso de confirmación.
- **Rationale**: Fiable, instantáneo, offline, sin costo ni API key. El valor del paso es la
  confirmación explícita (Principio II), no la elocuencia del texto.
- **Alternatives considered**: Claude API para redactar el resumen — queda como mejora
  opcional post-MVP (más natural, pero añade latencia, costo y dependencia de red).

## 6b. Doble captura cruzada por voz (US5 / FR-021–FR-024)

- **Decision**: `SpeechRecognition` de la **Web Speech API** (en navegador, `lang="es"`)
  para transcribir la cantidad dicha en voz alta durante el paso de cantidad. Se extrae el
  número de la transcripción (parser de números en español: "nueve" → 9, "noventa" → 90) y
  se coteja contra el valor digitado. Si difieren con confianza suficiente, alerta y exige
  resolver antes de guardar (`VoiceCapture` component + lógica en `domain/summary.ts` o un
  `domain/voice-match.ts` determinístico).
- **Rationale**: La Web Speech API es nativa del navegador (Chrome/Edge en tablet), sin
  backend ni costo. El cotejo es una comparación determinística — la "validación doble" del
  Principio II con dos canales independientes. Cubre el criterio "captura más natural" y
  refuerza "cero ambigüedad".
- **Degradación elegante (FR-023)**: si `SpeechRecognition` no existe, el micrófono está
  denegado, o la confianza de la transcripción es baja, la voz se desactiva y el flujo sigue
  solo con la tablet, sin falsas alertas. La tablet es siempre la fuente de verdad.
- **Alcance MVP**: se cotea solo la **cantidad** (dato más propenso al error "9 → 90");
  extender a unidad/producto es mejora futura. El parser de números en español se limita a
  enteros y decimales comunes del dominio.
- **Alternatives considered**:
  - STT en backend (Whisper u otro): mayor precisión pero añade latencia, costo,
    dependencia y complejidad — innecesario para cotejar un número (Principio VI).
  - Voz como canal único de captura: rechazado por la constitución (ruido de bodega).

## 7. Escaneo de código de barras (FR-004a)

- **Decision**: `@zxing/browser` para leer el código con la cámara de la tablet; usar
  `BarcodeDetector` nativa si el navegador la soporta. El código escaneado se busca contra
  la columna `codigo_barras` del catálogo de esa bodega.
- **Rationale**: Cero escritura (Principio III) y rápido en catálogos grandes. ZXing es
  maduro y funciona en navegador sin backend.
- **Nota de datos**: No todos los productos tienen código de barras; el fallback es la
  navegación visual (FR-004b).

## 8. Sincronización de sesión en tiempo real (FR-016/FR-017)

- **Decision**: Socket.IO con una "room" por bodega (`session:{bodegaId}`). Al confirmar un
  registro, el backend actualiza el estado de sesión y emite el registro a la room; los
  clientes recalculan duplicados/anomalías considerando todos los registros de esa bodega.
- **Rationale**: Cumple FR-017 con broadcast simple; evita construir CRDT u offline-first.
- **Alternatives considered**: polling REST (más simple pero con retardo perceptible y
  carga); base realtime externa (dependencia extra, Principio VI).

## 9. Autenticación por PIN (FR-018–FR-020)

- **Decision**: Tabla `operarios` con `pin` (hash simple para el MVP). Login: el frontend
  envía el PIN, el backend responde con el operario y un token de sesión ligero (JWT o
  cookie firmada). Cada registro guarda `operario_id`.
- **Rationale**: Cumple trazabilidad/anti-suplantación (FR-020) con complejidad mínima.
- **MVP scope**: sin bloqueo por intentos, sin recuperación de PIN, sin roles. Documentado
  como limitación en Complexity Tracking.
- **Alternatives considered**: OAuth/SSO (sobra y contradice Principio III/VI); selección de
  nombre sin secreto (rechazado por el usuario por riesgo de fraude).

## 10. Formato de salida para Oracle My Inventory (FR-015)

- **Decision**: Exportación bajo demanda a CSV/JSON con columnas
  `Nr.Artículo, cantidad, unidad` (+ bodega, operario, timestamp como metadatos). Sin
  integración real con el ERP.
- **Rationale**: El endpoint del reto es "info limpia lista para el ERP"; basta el formato
  correcto. La integración real está fuera de alcance (constitución).
- **Alternatives considered**: conector Oracle real — explícitamente fuera de alcance.

## Riesgos y mitigaciones (para /speckit-tasks)

- **Peso del alcance (realtime + PIN + anomalías) vs. 5 días** → priorizar US1 (flujo P1)
  como primer entregable demostrable; realtime, anomalías y duplicados sobre una base ya
  funcional.
- **Calidad de datos del Excel** (IDs faltantes, espacios invisibles, duplicados de bodega)
  → normalización en el seed; probar el seed temprano.
- **Permisos de cámara en tablet** → el escaneo es una vía alterna; el flujo funciona sin
  cámara vía selección visual.
