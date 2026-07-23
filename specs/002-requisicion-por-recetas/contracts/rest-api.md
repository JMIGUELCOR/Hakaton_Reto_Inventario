# Contract: REST API — Requisición por Recetas

Endpoints nuevos de 002, sobre el mismo backend/auth de 001 (token de sesión por PIN).
JSON. Errores con el mismo formato `{ "error": { "code", "message" } }`.

## Recetario

### GET /api/platos
Platos del recetario para las tarjetas del paso de plato (FR-001).

- 200: `[{ "id": 1, "nombre": "Ajiaco" }, ...]`

### GET /api/platos/{platoId}/ingredientes
Ingredientes de la receta (para transparencia/depuración; el cálculo lo hace el backend).

- 200:
  ```json
  [
    { "productoId": 10, "nombre": "PAPA CRIOLLA", "cantidadPorPorcion": 0.12, "unidad": "Kilogram", "enCatalogo": true },
    { "productoId": null, "nombre": "GUASCAS", "cantidadPorPorcion": 0.005, "unidad": "Kilogram", "enCatalogo": false }
  ]
  ```
- `enCatalogo:false` → el frontend/So lo marca (FR-010).

## Cálculo y confirmación de requisición

### POST /api/requisiciones/calcular
Calcula el faltante SIN persistir (FR-003–FR-006) y devuelve alertas de las dos capas de
anomalía + validación de catálogo. No confirma nada.

- Request:
  ```json
  { "bodegaId": 3, "platoId": 1, "porciones": 50 }
  ```
- 200:
  ```json
  {
    "resumen": "Para 50 Ajiacos hace falta pedir 3 insumos",
    "faltantes": [
      { "productoId": 10, "nombre": "PAPA CRIOLLA", "necesarioBase": 6.0, "stockBase": 2.0, "faltanteBase": 4.0, "unidadBase": "Kilogram" }
    ],
    "sinFaltante": [ { "productoId": 22, "nombre": "SAL" } ],
    "alertas": [
      { "tipo": "CATALOGO", "mensaje": "GUASCAS no está en el catálogo; se omite del cálculo.", "bloqueante": false },
      { "tipo": "ANOMALIA_PORCIONES", "mensaje": "Normalmente ~50; declaraste 500. ¿Correcto?", "bloqueante": false },
      { "tipo": "ANOMALIA_PEDIDO", "insumo": "CEBOLLA", "mensaje": "Normalmente se piden ~9 kg; hoy ~90 kg. ¿Correcto?", "bloqueante": false }
    ],
    "nadaQuePedir": false
  }
  ```
- `nadaQuePedir:true` cuando todos los insumos tienen stock suficiente (FR-006).
- Tipos de alerta: `CATALOGO` (FR-010), `ANOMALIA_PORCIONES` (FR-011), `ANOMALIA_PEDIDO`
  (FR-018), `DUPLICADO_PLATO` (FR-013).

### POST /api/requisiciones/confirmar
Persiste la requisición tras el "Sí" (FR-007/FR-014). No ejecuta compra (FR-008).

- Request:
  ```json
  { "bodegaId": 3, "platoId": 1, "porciones": 50, "resolucionDuplicado": null }
  ```
  `resolucionDuplicado` ∈ `null | "sumar" | "reemplazar"` (solo si hubo DUPLICADO_PLATO).
- 201:
  ```json
  { "requisicionId": 8, "lineas": [ { "productoId": 10, "faltanteBase": 4.0, "unidadBase": "Kilogram" } ] }
  ```
- 409: `{ "error": { "code": "DUPLICADO_SIN_RESOLUCION", "message": "..." } }`.

## Reportes

### GET /api/reportes/pedido-vs-usado?bodegaId={id}&periodo=2026-07
Reporte de valor agregado (FR-015–FR-017).

- 200:
  ```json
  {
    "periodo": "2026-07",
    "items": [
      { "productoId": 10, "nombre": "PAPA CRIOLLA", "pedidoBase": 4.0, "usadoBase": 3.0, "diferenciaBase": 1.0, "clasificacion": "sobrepedido" },
      { "productoId": 22, "nombre": "SAL", "pedidoBase": 0, "usadoBase": null, "clasificacion": "sin_dato" }
    ]
  }
  ```
- `clasificacion` ∈ `subutilizado | sobrepedido | dentro_de_lo_esperado | sin_dato`.
- `usadoBase: null` + `clasificacion: "sin_dato"` cuando no hay consumo registrado (FR-017).

## Dependencias de 001 (reutilizadas)

- Auth: `POST /api/auth/login` (PIN) de 001.
- Stock actual: el cálculo usa el stock/inventario de 001 para la bodega seleccionada.
- Catálogo/unidades: `producto` y `unidad_por_producto` de 001.
