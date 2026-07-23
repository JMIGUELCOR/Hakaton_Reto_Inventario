# Phase 0 Research: Requisición por Recetas

Decisiones para resolver los unknowns del Technical Context. 002 reutiliza el stack de 001;
aquí solo se documentan las decisiones propias de recetas/requisición/reportes.

## 1. Relación con 001 (dependencia vs. duplicación)

- **Decision**: 002 se construye sobre la misma app y base de datos de 001. Reutiliza
  `bodega`, `producto`, `unidad_por_producto`, `operario`, `catalog.ts`, `anomaly.ts` y el
  login por PIN.
- **Rationale**: Evita duplicar catálogo/stock/auth y garantiza que el faltante se calcula
  contra el stock real capturado en 001. Consistente con Principio VI.
- **Alternatives considered**: servicio/app aparte — duplicaría datos y rompería la relación
  "faltante = necesario − stock actual".

## 2. Modelo del recetario (plato → ingredientes)

- **Decision**: `platos` (nombre) + `ingredientes_receta` (plato_id, producto_id, cantidad
  por porción, unidad). Cada ingrediente referencia un `producto` real del catálogo de 001.
- **Rationale**: Permite validar cada ingrediente contra catálogo (FR-009/FR-010) y calcular
  en la unidad base del producto. Vincular a `producto` real hace el demo creíble.
- **Alternatives considered**: recetas como texto/JSON libre — impediría la validación de
  catálogo y el cálculo por unidad base.

## 3. Cálculo de requisición (FR-003/FR-004)

- **Decision**: Para cada ingrediente: `necesario = cantidad_por_porcion × porciones`
  (convertido a unidad base); `faltante = max(0, necesario − stock_actual)`. Se muestran solo
  los faltantes > 0 (FR-005); si todos son 0, mensaje explícito "no hace falta pedir" (FR-006).
- **Rationale**: Regla determinística y testeable; cubre el ejemplo "50 ajiacos".
- **Nota**: `stock_actual` se toma en vivo del inventario de la cocina/bodega seleccionada
  (FR-000); un stock negativo (faltante ya existente) aumenta el faltante (edge case).
- **Alternatives considered**: reservar/descontar stock entre declaraciones — rechazado en
  clarify (stock en vivo, sin reserva, para el MVP).

## 4. Selección de cocina/bodega de referencia (FR-000)

- **Decision**: Primer paso del flujo = tarjeta de cocina/bodega (reusa el patrón de
  `WarehousePick` de 001); fija la referencia de stock para todo el cálculo.
- **Rationale**: Consistencia con el Paso 1 de 001 y con Principio IV. Un colaborador puede
  trabajar en distintas cocinas sin configuración de perfil.
- **Alternatives considered**: cocina fija por perfil — menos flexible; descartado en clarify.

## 5. Anomalía en dos capas (FR-011 entrada + FR-018 salida)

- **Decision**: Reutilizar `anomaly.ts` de 001 con dos históricos distintos:
  - **Capa entrada** (FR-011): porciones declaradas vs. `historico` de porciones del plato.
  - **Capa salida** (FR-018): cantidad de pedido por insumo vs. `historico_pedidos` de ese
    insumo en esa cocina.
  - Ambas usan el mismo umbral (±50 % / orden de magnitud) y el mínimo de 6 meses; se activan
    de forma independiente por plato/insumo.
- **Rationale**: Cierra el criterio del reto "9 kg de cebolla → 90" sobre el pedido, además
  de prevenir errores de digitación de porciones, sin escribir un motor nuevo.
- **Alternatives considered**: solo capa de entrada — no captura pedidos atípicos por stock
  bajo/receta; el usuario pidió explícitamente la capa de salida.

## 6. Duplicado de declaración de plato (FR-013)

- **Decision**: Reutilizar el mecanismo de duplicados de 001: si el mismo plato ya se declaró
  en la sesión activa, preguntar sumar porciones o reemplazar.
- **Rationale**: Coherencia de interacción entre ambos features.
- **Alternatives considered**: permitir declaraciones duplicadas silenciosas — genera doble
  pedido; rechazado.

## 7. Reportes pedido vs. usado (FR-015–FR-017)

- **Decision**: `report.ts` cruza `lineas_requisicion` (pedido) con `registros_uso`
  (consumo, simulado en MVP) por insumo/periodo. Clasifica: `subutilizado` (usado ≪ pedido),
  `sobrepedido` (pedido ≫ usado), `dentro_de_lo_esperado`, o `sin_dato` si no hay consumo.
- **Rationale**: Cumple el criterio "suma puntos" con una consulta y una regla de umbral
  simple. `sin_dato` evita inventar valores (FR-017).
- **MVP data shortcut**: `registros_uso` se precargan/simulan desde datos de ejemplo (igual
  que el recetario), sin cambiar la regla del reporte.
- **Alternatives considered**: BI/analytics real — fuera de alcance (Principio VI).

## 8. "Sin ejecutar compra real" (FR-008)

- **Decision**: La confirmación produce un registro `requisiciones` + `lineas_requisicion`
  (solo consulta/export). No hay integración con proveedores ni pagos.
- **Rationale**: Explícitamente fuera de alcance en la constitución; el reto pide "calcular
  qué pedir", no comprar.

## Riesgos y mitigaciones (para /speckit-tasks)

- **002 es el 2º feature sobre un alcance ya grande** → priorizar US1 (cálculo de faltante)
  como entregable demostrable; anomalías de pedido y reportes después.
- **Calidad del recetario simulado** → mapear ingredientes a productos reales del catálogo
  para que el faltante sea creíble; validar contra catálogo desde el inicio.
- **Dependencia de 001** → 002 no se puede demostrar sin el stock e inventario de 001; el
  orden de implementación es 001 → 002.
