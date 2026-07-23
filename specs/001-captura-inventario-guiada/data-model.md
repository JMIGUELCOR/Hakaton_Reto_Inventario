# Phase 1 Data Model: Captura de Inventario Guiada

Modelo de datos derivado de las entidades del spec y sembrado desde `BODEGAS Y STOCK.xlsx`.
Motor: SQLite. Los nombres de tabla van en `snake_case`.

## Diagrama de relaciones (resumen)

```text
operarios ──< registros_conteo >── productos ──< unidades_por_producto
                     │                  │
                     │                  └──< historico_existencias
                 bodegas ──< productos
                     │
                     └──< sesiones_conteo ──< registros_conteo
```

## Entidades

### bodega
Ubicación física a inventariar.

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | INTEGER PK | autoincrement |
| nombre | TEXT NOT NULL | normalizado (trim, colapsar espacios); único lógico |
| nombre_original | TEXT | tal cual venía en el Excel (auditoría) |

- Se siembra de la hoja `BODEGAS DISPONIBLES`; deduplicar por nombre normalizado.

### producto
Artículo del catálogo, por bodega (mismo artículo puede existir en varias bodegas con
distinto ID/stock).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | INTEGER PK | autoincrement |
| bodega_id | INTEGER FK → bodega | NOT NULL |
| nr_articulo | TEXT NULL | ID del Excel; puede faltar |
| nombre | TEXT NOT NULL | nombre normalizado |
| nombre_original | TEXT | crudo del Excel |
| codigo_barras | TEXT NULL | vía de búsqueda, puede faltar |
| identidad | TEXT NOT NULL | `nr_articulo` si existe, si no `nombre` normalizado |
| frecuencia | INTEGER DEFAULT 0 | para priorización (FR-002) |
| unidad_base | TEXT NOT NULL | unidad canónica del artículo (de `Unidad` del Excel) |

- **Identidad única** dentro de bodega: `(bodega_id, identidad)`.
- **Validación de catálogo** (FR-función 1): un conteo es válido solo si su producto existe
  en `producto` para esa bodega.

### unidad_por_producto
Unidades de medida permitidas para un producto (FR-006/FR-007).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | INTEGER PK | |
| producto_id | INTEGER FK → producto | NOT NULL |
| unidad | TEXT NOT NULL | ∈ {Unidad, Kilogram, Liter, Portion, Caja, Bolsa, Botella} |
| factor_a_base | REAL NOT NULL DEFAULT 1 | conversión a `unidad_base` (para sumar duplicados) |

- Único: `(producto_id, unidad)`.
- En el MVP, el conjunto permitido se deriva de la `unidad_base` del Excel + un mapa de
  equivalencias razonable (p. ej. peso → Kilogram; volumen → Liter; conteo → Unidad/Caja/
  Bolsa/Botella según categoría). Documentado en el seed.

### historico_existencias
Referencia de cantidades habituales para el motor de anomalías (FR-010/FR-011).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | INTEGER PK | |
| producto_id | INTEGER FK → producto | NOT NULL |
| valor_habitual | REAL NOT NULL | mediana/promedio del rango habitual (en unidad_base) |
| muestras | INTEGER NOT NULL | nº de observaciones; ≥ umbral (≈6 meses) habilita anomalías |
| origen | TEXT | 'seed-xlsx' en MVP, 'app' cuando lo genere el uso real |

- **Regla de activación** (FR-011): la anomalía solo opera si `muestras ≥ MIN_MUESTRAS`
  (equivalente a los 6 meses). En MVP se siembra con `origen='seed-xlsx'` y `muestras`
  marcadas como suficientes.

### operario
Persona que cuenta (FR-018–FR-020).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | INTEGER PK | |
| nombre | TEXT NOT NULL | mostrado tras login |
| pin_hash | TEXT NOT NULL | hash simple del PIN (MVP) |

- PIN único por operario (validación en login). Sin bloqueo por intentos en MVP.

### sesion_conteo
Sesión activa de conteo de una bodega, compartida por varias tablets (FR-016/FR-017).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | INTEGER PK | |
| bodega_id | INTEGER FK → bodega | NOT NULL |
| estado | TEXT | 'activa' \| 'cerrada' |
| iniciada_en | TEXT (ISO) | |

- **Una sesión activa por bodega**: bodegas distintas tienen sesiones paralelas
  independientes; la misma bodega comparte una única sesión activa entre tablets.

### registro_conteo
Resultado confirmado de contar un producto (FR-013/FR-015).

| Campo | Tipo | Reglas |
|-------|------|--------|
| id | INTEGER PK | |
| sesion_id | INTEGER FK → sesion_conteo | NOT NULL |
| bodega_id | INTEGER FK → bodega | NOT NULL (denormalizado para export) |
| producto_id | INTEGER FK → producto | NOT NULL |
| operario_id | INTEGER FK → operario | NOT NULL (FR-020) |
| cantidad | REAL NOT NULL | acepta decimales y cero; se guarda en unidad registrada |
| unidad | TEXT NOT NULL | debe ser válida para el producto (FR-007) |
| cantidad_base | REAL NOT NULL | cantidad convertida a `unidad_base` (para sumar/exportar) |
| voz_valor | REAL NULL | cantidad transcrita por voz, si hubo doble captura (FR-021) |
| voz_coincidio | INTEGER NULL | 1 = voz y tablet coincidieron; 0 = hubo discrepancia resuelta; NULL = sin voz (trazabilidad, FR-022/US5) |
| creado_en | TEXT (ISO) | timestamp de confirmación |

- **Duplicados en sesión** (FR-012): único lógico `(sesion_id, producto_id)`; un segundo
  registro del mismo producto dispara la pregunta reemplazar/sumar en vez de insertar.
- **Persistencia** (FR-013): un `registro_conteo` solo se crea tras confirmación "Sí".

## Reglas de validación mapeadas a las 4 funciones de IA

| Función (constitución) | Regla de datos | Requisitos |
|------------------------|----------------|------------|
| 1. Validar catálogo | El producto existe en `producto` para la bodega (por `identidad`). | FR-003, US2 |
| 2. Validar unidades | La unidad ∈ `unidad_por_producto` del producto. | FR-006/FR-007 |
| 3. Detectar anomalías | `|cantidad_base − valor_habitual|` supera umbral y `muestras ≥ MIN`. | FR-010/FR-011 |
| 4. Prevenir duplicados | Existe `registro_conteo` con `(sesion_id, producto_id)`. | FR-012 |

## Conversión a unidad base (duplicados compuestos)

Para sumar "1 Caja" + "3 Unidad" del mismo producto (FR-012), cada unidad tiene
`factor_a_base`; `cantidad_base = cantidad × factor_a_base`. La suma se hace en
`cantidad_base` y se muestra en la unidad base del producto.

## Doble captura por voz (US5 / FR-021–FR-024)

El cotejo voz-vs-tablet ocurre en el frontend/backend ANTES de persistir: no se crea una
tabla nueva, solo se registran en `registro_conteo` los campos de trazabilidad (`voz_valor`,
`voz_coincidio`). El valor guardado (`cantidad`) es siempre el resuelto por el operario; una
discrepancia sin resolver no produce registro (FR-024). El reconocimiento y el parser de
números en español viven en el cliente (Web Speech API); el backend solo recibe el valor
final + la metadata de cotejo.

## Estado / transiciones

- **sesion_conteo**: `activa → cerrada` (al terminar el conteo de la bodega).
- **registro_conteo**: no tiene borrador persistido; existe solo tras "Sí". Un "No" en
  confirmación descarta el borrador en memoria (frontend), nada se escribe (FR-013).

## Datos de siembra (MVP)

- `bodega`, `producto`, `unidad_por_producto`, `historico_existencias` → desde
  `BODEGAS Y STOCK.xlsx`.
- `operario` → 3–5 operarios de ejemplo con PIN conocido (para el demo).
- `sesion_conteo`, `registro_conteo` → vacías al inicio; se llenan en la demo.
