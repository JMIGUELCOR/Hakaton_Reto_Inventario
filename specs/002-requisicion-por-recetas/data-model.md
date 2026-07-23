# Phase 1 Data Model: Requisición por Recetas

Tablas nuevas de 002, sobre la misma base SQLite de 001. Reutiliza `bodega`, `producto`,
`unidad_por_producto`, `operario` de 001 (ver `specs/001-.../data-model.md`).

## Diagrama (adiciones)

```text
platos ──< ingredientes_receta >── producto (de 001)
   │
   └──< declaraciones_preparacion >── operario (de 001)
                     │                    bodega (de 001)
                     └──< requisiciones ──< lineas_requisicion >── producto (de 001)

historico_pedidos >── producto (de 001) , bodega (de 001)
registros_uso     >── producto (de 001) , bodega (de 001)
```

## Entidades

### plato
Preparación estándar del recetario.

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | INTEGER PK | |
| nombre | TEXT NOT NULL | p. ej. "Ajiaco" |

### ingrediente_receta
Ingrediente de un plato, vinculado a un producto real (FR-003).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | INTEGER PK | |
| plato_id | INTEGER FK → plato | NOT NULL |
| producto_id | INTEGER FK → producto (001) | NULL si el ingrediente no está en catálogo |
| nombre_ingrediente | TEXT NOT NULL | nombre en la receta (para señalar faltantes de catálogo) |
| cantidad_por_porcion | REAL NOT NULL | en `unidad` |
| unidad | TEXT NOT NULL | debe existir en `unidad_por_producto` del producto |

- **Validación de catálogo** (FR-009/FR-010): si `producto_id` es NULL, el ingrediente no
  existe en catálogo → se señala pero no detiene el cálculo del resto.

### declaracion_preparacion
Entrada que dispara el cálculo (FR-000/FR-002).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | INTEGER PK | |
| bodega_id | INTEGER FK → bodega (001) | NOT NULL (cocina de referencia, FR-000) |
| plato_id | INTEGER FK → plato | NOT NULL |
| porciones | REAL NOT NULL | ≥ 0; cero = "no se preparó nada" (edge case) |
| operario_id | INTEGER FK → operario (001) | NOT NULL |
| creado_en | TEXT (ISO) | |

- **Duplicado de plato en sesión** (FR-013): único lógico `(bodega_id, plato_id, día)`; una
  segunda declaración del mismo plato ofrece sumar/reemplazar.

### requisicion
Resultado confirmado tras el "Sí" (FR-007/FR-014).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | INTEGER PK | |
| declaracion_id | INTEGER FK → declaracion_preparacion | NOT NULL |
| bodega_id | INTEGER FK → bodega (001) | NOT NULL |
| confirmada_por | INTEGER FK → operario (001) | NOT NULL |
| creada_en | TEXT (ISO) | |

- **No ejecuta compra** (FR-008): es solo un registro de consulta/export.

### linea_requisicion
Faltante calculado por insumo (FR-004/FR-005).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | INTEGER PK | |
| requisicion_id | INTEGER FK → requisicion | NOT NULL |
| producto_id | INTEGER FK → producto (001) | NOT NULL |
| necesario_base | REAL NOT NULL | receta × porciones (unidad base) |
| stock_actual_base | REAL NOT NULL | stock en vivo al momento del cálculo |
| faltante_base | REAL NOT NULL | `max(0, necesario − stock)` |
| unidad_base | TEXT NOT NULL | unidad canónica del producto |

- Solo se materializan líneas con `faltante_base > 0` en la vista de "a pedir" (FR-005), pero
  se puede persistir todo el cálculo para trazabilidad.

### historico_pedidos
Referencia para la anomalía de pedido por insumo (FR-018/FR-019).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | INTEGER PK | |
| producto_id | INTEGER FK → producto (001) | NOT NULL |
| bodega_id | INTEGER FK → bodega (001) | NOT NULL |
| pedido_habitual_base | REAL NOT NULL | cantidad habitual de pedido de ese insumo |
| muestras | INTEGER NOT NULL | ≥ umbral (≈6 meses) habilita la anomalía de pedido |
| origen | TEXT | 'seed-xlsx' en MVP |

### registro_uso
Consumo real por insumo/periodo, para el reporte (FR-015–FR-017).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | INTEGER PK | |
| producto_id | INTEGER FK → producto (001) | NOT NULL |
| bodega_id | INTEGER FK → bodega (001) | NOT NULL |
| periodo | TEXT | p. ej. '2026-07' |
| cantidad_usada_base | REAL NOT NULL | consumo real (simulado en MVP) |

## Reglas de validación mapeadas

| Función / regla | Regla de datos | Requisitos |
|-----------------|----------------|------------|
| Validar catálogo (ingredientes) | `ingrediente_receta.producto_id` no nulo; si nulo, señalar. | FR-009/FR-010 |
| Cálculo de faltante | `faltante_base = max(0, necesario_base − stock_actual_base)` | FR-003/FR-004/FR-005 |
| Anomalía de porciones (entrada) | porciones vs. histórico de porciones del plato, ≥ MIN muestras | FR-011/FR-012 |
| Anomalía de pedido (salida) | `faltante_base` del insumo vs. `historico_pedidos`, ≥ MIN muestras | FR-018/FR-019 |
| Duplicado de plato | `(bodega_id, plato_id, día)` ya declarado | FR-013 |
| Clasificación de reporte | comparar `linea_requisicion` vs. `registro_uso`; `sin_dato` si no hay uso | FR-015–FR-017 |

## Datos de siembra (MVP)

- `plato`, `ingrediente_receta` → recetario de ejemplo (5–15 platos), ingredientes mapeados a
  `producto` reales del catálogo de 001.
- `historico_pedidos`, `registro_uso` → simulados desde datos de ejemplo derivados del Excel.
- `historico` de porciones por plato → simulado para habilitar la anomalía de entrada.
