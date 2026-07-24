# Frontend — Captura de Inventario Guiada

App React + Vite para tablet corporativa (landscape). Ver
[`specs/001-captura-inventario-guiada/quickstart.md`](../specs/001-captura-inventario-guiada/quickstart.md)
para los escenarios de validación (V1–V8).

## Setup

```bash
npm install
```

Requiere el backend corriendo en `http://localhost:3000` (ver `../backend/README.md`) — Vite
hace proxy de `/api` y `/socket.io` hacia ahí (`vite.config.ts`).

## Desarrollo

```bash
npm run dev      # http://localhost:5173
npm run build    # type-check + build de producción
```

### Probar la concurrencia entre tablets reales (escenario V6)

Para abrir la app desde varias tablets en la misma red (WiFi de la bodega) y validar la
sincronización en tiempo real (FR-016/FR-017):

```bash
npm run dev -- --host    # expone Vite en la IP de la máquina (p. ej. http://192.168.1.20:5173)
```

Luego abre esa IP en cada tablet. El backend debe ser accesible desde la red; si las tablets
no pueden alcanzar `localhost:3000`, ajusta el proxy de `vite.config.ts` o configura
`CORS_ORIGIN` en el backend con la IP/host correspondiente.

## Notas de UI

- Estilo visual tipo Kahoot: tarjetas y botones grandes, una decisión por pantalla
  (Principio III/IV de la constitución).
- El escaneo de código de barras y la doble captura por voz requieren permisos de
  cámara/micrófono del navegador; si no están disponibles, el flujo sigue funcionando solo
  con selección táctil (degradación elegante).
- Pensado para landscape; en portátil angosto muestra un aviso para rotar la tablet.

## Estructura

- `src/screens/` — una pantalla por decisión (PIN, almacén, producto, cantidad, unidad,
  confirmación).
- `src/components/` — Card, BigButton, NumericKeypad, AlertModal, BarcodeScanner,
  VoiceCapture, DuplicateModal.
- `src/state/` — estado de sesión de conteo (Context + reducer) y sincronización realtime.
- `src/api/` — cliente REST tipado.
