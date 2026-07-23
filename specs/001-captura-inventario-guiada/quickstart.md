# Quickstart & Validación: Captura de Inventario Guiada

Guía para levantar el proyecto y validar de punta a punta que el feature 001 cumple sus
historias de usuario. No incluye código de implementación (eso va en `tasks.md`).

## Prerequisitos

- Node.js 20 LTS y npm.
- El archivo `contexto/BODEGAS Y STOCK.xlsx` presente en el repo (fuente de siembra).
- Navegador moderno (idealmente en una tablet, landscape). Para probar el escáner, cámara
  disponible y permiso concedido.

## Setup

```bash
# En la raíz del repo
cd backend && npm install
cd ../frontend && npm install

# Sembrar la base SQLite desde el Excel (crea data/inventario.db)
cd ../backend && npm run seed
```

`npm run seed` normaliza bodegas y productos, deriva unidades permitidas, y precarga el
histórico simulado para anomalías (atajo de datos MVP).

## Levantar la app

```bash
# Terminal 1 — backend (API + Socket.IO)
cd backend && npm run dev      # http://localhost:3000

# Terminal 2 — frontend (Vite)
cd frontend && npm run dev     # http://localhost:5173
```

Abrir `http://localhost:5173` en la tablet/navegador.

## Escenarios de validación (mapeados al spec)

### V1 — Flujo completo de 5 pasos (US1, P1)
1. Ingresar un PIN de operario de ejemplo → entra a selección de almacén.
2. Tocar una tarjeta de bodega → aparece la lista de productos priorizada.
3. Tocar un producto → pantalla de cantidad; ajustar con +/- y teclado (probar un decimal).
4. Elegir una unidad de los íconos mostrados → confirmación.
5. Ver el resumen en lenguaje natural y tocar **Sí** → el registro queda guardado y vuelve a
   selección de producto.
- **Esperado**: registro con bodega, producto, cantidad, unidad y operario correctos; < 20 s;
  sin haber escrito texto (SC-001, SC-002, SC-006).

### V2 — Unidad inválida (US2, P1)
1. Elegir un producto con unidades restringidas conocidas.
2. Verificar que el Paso 4 solo muestra las unidades válidas.
- **Esperado**: no aparecen unidades no válidas; si se fuerza una inválida, alerta bloqueante
  antes de guardar (SC-003).

### V3 — Anomalía vs. histórico (US3, P2)
1. Elegir un producto con histórico sembrado (p. ej. habitual ~9).
2. Ingresar una cantidad normal → sin alerta.
3. Repetir con una cantidad muy alta (p. ej. 90) → alerta y confirmación extra.
- **Esperado**: alerta solo en el caso atípico, con confirmación explícita adicional (SC-004).

### V4 — Duplicado en sesión (US4, P2)
1. Registrar un producto y confirmarlo.
2. Volver a seleccionar el mismo producto (incluso con otra unidad, p. ej. "1 Caja" luego
   "3 Unidad").
- **Esperado**: el sistema pregunta reemplazar/sumar; al **sumar**, convierte a unidad base
  y acumula (SC-005).

### V5 — Escaneo de código de barras (US1 / FR-004a)
1. En la pantalla de producto, escanear un código presente en el catálogo.
- **Esperado**: selecciona el producto automáticamente. Un código no encontrado devuelve a
  navegación visual sin bloquear.

### V5b — Doble captura por voz (US5 / FR-021–FR-024)
1. En el paso de cantidad, con micrófono disponible, decir la cantidad en voz alta y digitar
   el mismo valor en la tablet → sin alerta de discrepancia.
2. Repetir diciendo un valor distinto al digitado (p. ej. decir "nueve", digitar 90) →
   alerta bloqueante mostrando ambos valores; elegir el correcto y confirmar.
3. Denegar el micrófono o probar en un navegador sin `SpeechRecognition` → el flujo se
   completa solo con la tablet, sin error.
- **Esperado**: detecta el 100% de las discrepancias reconocidas con confianza; degrada sin
  falsas alertas cuando la voz no está disponible (SC-010).

### V6 — Concurrencia entre tablets (FR-016/FR-017)
1. Abrir la app en dos navegadores/tablets, iniciar sesión con PINs distintos, elegir la
   **misma** bodega.
2. En la tablet A, confirmar un producto.
3. En la tablet B, seleccionar ese mismo producto.
- **Esperado**: la tablet B ve el registro de A (evento `registro:nuevo`) y detecta el
  duplicado, preguntando reemplazar/sumar (SC-008).

### V7 — Login / anti-suplantación (FR-018–FR-020)
1. Ingresar un PIN incorrecto → alerta genérica, no avanza.
2. Ingresar un PIN válido → cada registro confirmado queda atribuido a ese operario.
- **Esperado**: 100% de registros atribuidos al operario del PIN activo (SC-009).

### V8 — Export para ERP (FR-015)
1. Tras varios registros, llamar `GET /api/bodegas/{id}/export?formato=csv`.
- **Esperado**: CSV con `Nr.Articulo,cantidad,unidad` + metadatos, limpio y cargable.

## Pruebas automatizadas (acotadas)

```bash
cd backend && npm test    # Vitest: domain/catalog, units, anomaly, duplicates
```

Cubren la lógica de las 4 funciones de IA (no UI). Consistente con el Principio VI
(testing acotado a lo crítico del dominio).

## Contratos de referencia

- REST: [contracts/rest-api.md](./contracts/rest-api.md)
- Realtime: [contracts/realtime-events.md](./contracts/realtime-events.md)
- Modelo de datos: [data-model.md](./data-model.md)
