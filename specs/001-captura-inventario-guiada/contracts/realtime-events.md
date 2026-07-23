# Contract: Realtime Events (Socket.IO) — Sesión de Conteo

Sincronización de la sesión de conteo compartida entre tablets que cuentan la misma bodega
(FR-016/FR-017). Transporte: Socket.IO. Namespace por defecto; una **room por bodega**:
`session:{bodegaId}`.

## Conexión y unión a sala

- El cliente conecta con el token de sesión (mismo del login) en el handshake:
  `io({ auth: { token } })`. El servidor rechaza conexiones sin token válido.

### Client → Server: `session:join`
- Payload: `{ "bodegaId": 1 }`
- El servidor une el socket a `session:{bodegaId}` y responde con el estado actual.
- Ack: `{ "sesionId": 3, "registros": [ { "productoId": 10, "cantidadBase": 9, "unidad": "Kilogram", "operario": "Ana" } ] }`

### Client → Server: `session:leave`
- Payload: `{ "bodegaId": 1 }` — el socket sale de la room (p. ej. al cambiar de bodega o
  cerrar sesión).

## Difusión de registros

### Server → Client: `registro:nuevo`
Emitido a la room cuando cualquier tablet confirma un registro (tras
`POST /confirmar`). Permite que las demás tablets actualicen su vista de duplicados/anomalías
(FR-017).

- Payload:
  ```json
  {
    "sesionId": 3,
    "registroId": 55,
    "productoId": 10,
    "identidad": "12345",
    "cantidadBase": 9,
    "unidad": "Kilogram",
    "operario": "Ana",
    "creadoEn": "2026-07-23T14:05:00Z"
  }
  ```

### Server → Client: `registro:actualizado`
Emitido cuando un registro existente se reemplaza o se suma (resolución de duplicado).

- Payload: igual que `registro:nuevo` + `"resolucion": "reemplazar" | "sumar"`.

## Reglas de consistencia

- La detección de duplicados (FR-012) y de anomalías (FR-010) del backend considera **todos**
  los `registro_conteo` de la sesión de la bodega, no solo los del socket que pregunta —
  por eso `POST /validar` consulta el estado compartido del servidor, no el del cliente.
- Si dos tablets confirman el mismo producto casi a la vez (edge case), el segundo
  `POST /confirmar` detecta el duplicado ya persistido por el primero y responde pidiendo
  `resolucion` (409), reutilizando el mismo flujo de FR-012.
- Latencia objetivo de propagación: < 2 s (cuasi real).
