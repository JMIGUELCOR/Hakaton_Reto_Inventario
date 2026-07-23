# Contract: REST API — Captura de Inventario

Contrato de los endpoints REST del backend. Formato JSON. Auth por token de sesión (header
`Authorization: Bearer <token>`) salvo el login. Todos los errores devuelven
`{ "error": { "code": string, "message": string } }`.

## Auth

### POST /api/auth/login
Login por PIN (FR-018/FR-019).

- Request: `{ "pin": "1234" }`
- 200: `{ "token": "<jwt>", "operario": { "id": 1, "nombre": "Ana" } }`
- 401: `{ "error": { "code": "PIN_INVALIDO", "message": "PIN incorrecto" } }`
  (mensaje genérico, no revela si el PIN existe — FR-019).

## Catálogo / navegación

### GET /api/bodegas
Lista de bodegas para las tarjetas del Paso 1 (FR-001).

- 200: `[{ "id": 1, "nombre": "Almacén Suministros" }, ...]`

### GET /api/bodegas/{bodegaId}/productos
Productos de la bodega, **priorizados por frecuencia** (FR-002). Soporta exploración.

- Query opcional: `?cursor=<id>&limit=50` (paginación para catálogos grandes, FR-004).
- 200:
  ```json
  {
    "items": [
      { "id": 10, "nombre": "HARINA HAZ DE OROS 5KG", "unidadBase": "Kilogram", "frecuencia": 42 }
    ],
    "nextCursor": 60
  }
  ```

### GET /api/bodegas/{bodegaId}/productos/por-codigo/{codigo}
Resolver un producto por código de barras escaneado (FR-004a).

- 200: `{ "id": 10, "nombre": "...", "unidadBase": "Kilogram" }`
- 404: `{ "error": { "code": "CODIGO_NO_ENCONTRADO", "message": "..." } }` → el frontend
  vuelve a navegación visual (FR-004b).

### GET /api/productos/{productoId}/unidades
Unidades **permitidas** para ese producto (FR-006). El Paso 4 solo muestra estas.

- 200: `[{ "unidad": "Kilogram", "factorABase": 1 }, { "unidad": "Bolsa", "factorABase": 5 }]`
- Si el producto no tiene unidades válidas → lista vacía; el frontend muestra alerta y no
  deja avanzar (edge case de datos incompletos).

## Conteo

### POST /api/sesiones/{bodegaId}/validar
Valida un borrador ANTES de confirmar (no persiste). Ejecuta las 4 funciones y devuelve
alertas (FR-007, FR-010, FR-012). Es la "validación doble" previa al resumen.

- Request (`vozValor` es opcional; solo si hubo doble captura por voz — FR-021):
  ```json
  { "productoId": 10, "cantidad": 90, "unidad": "Kilogram", "vozValor": 9 }
  ```
- 200:
  ```json
  {
    "resumen": "Vas a registrar 90 kilogramos de HARINA HAZ DE OROS 5KG",
    "alertas": [
      { "tipo": "DISCREPANCIA_VOZ", "mensaje": "Dijiste 9 pero digitaste 90. ¿Cuál es el correcto?", "opciones": ["usar_voz", "usar_tablet"], "bloqueante": true },
      { "tipo": "ANOMALIA", "mensaje": "Normalmente ~9 en esta bodega. ¿Es correcto 90?", "bloqueante": false },
      { "tipo": "DUPLICADO", "mensaje": "Ya registraste este producto.", "opciones": ["reemplazar", "sumar"] }
    ],
    "unidadValida": true
  }
  ```
- Tipos de alerta: `UNIDAD_INVALIDA` (bloqueante, FR-007), `DISCREPANCIA_VOZ` (bloqueante:
  hay que resolver antes de guardar, FR-022/FR-024), `ANOMALIA` (requiere confirmación
  extra, FR-010), `DUPLICADO` (requiere elegir reemplazar/sumar, FR-012).
- **Orden de precedencia** (edge case): `UNIDAD_INVALIDA` → `DISCREPANCIA_VOZ` → `ANOMALIA`/
  `DUPLICADO`. La discrepancia de voz solo se evalúa si `vozValor` viene con confianza
  suficiente; si no viene o es de baja confianza, no se genera esta alerta (FR-023).

### POST /api/sesiones/{bodegaId}/confirmar
Persiste el registro tras el "Sí" del operario (FR-013). Idempotente respecto a duplicados
según `resolucion`.

- Request (`vozValor`/`vozCoincidio` opcionales, para trazabilidad — FR-022):
  ```json
  { "productoId": 10, "cantidad": 9, "unidad": "Kilogram", "resolucion": "sumar", "vozValor": 9, "vozCoincidio": false }
  ```
  `resolucion` ∈ `null | "reemplazar" | "sumar"` (solo requerido si hubo alerta DUPLICADO).
  Si hubo `DISCREPANCIA_VOZ`, `cantidad` debe ser el valor ya resuelto por el operario
  (FR-024); el backend rechaza confirmar con discrepancia sin resolver.
- 201: `{ "registroId": 55, "cantidadBase": 9, "sesionId": 3 }`
- 409: `{ "error": { "code": "DUPLICADO_SIN_RESOLUCION", "message": "..." } }` si había
  duplicado y no se envió `resolucion`.

## Export

### GET /api/bodegas/{bodegaId}/export?formato=csv|json
Exporta los registros confirmados en formato listo para Oracle My Inventory (FR-015).

- 200 (`json`): `[{ "nrArticulo": "12345", "cantidad": 90, "unidad": "Kilogram" }, ...]`
- 200 (`csv`): cabecera `Nr.Articulo,cantidad,unidad` + filas.
- Metadatos (bodega, operario, timestamp) van como columnas extra en CSV / campos extra en
  JSON, sin romper el formato base que espera el ERP.
