# Quickstart & Validación: Requisición por Recetas

Guía para validar el feature 002. **Requiere 001 funcionando** (comparten app y base de
datos). No incluye código de implementación (eso va en `tasks.md`).

## Prerequisitos

- Haber completado el setup de 001 (ver `specs/001-.../quickstart.md`): backend, frontend y
  `data/inventario.db` sembrado.
- Sembrar los datos de recetas/pedidos/consumo simulados:

```bash
cd backend && npm run seed:recetas   # platos, ingredientes, historico_pedidos, registros_uso
```

## Levantar la app

Igual que 001 (mismo backend y frontend):

```bash
cd backend && npm run dev      # http://localhost:3000
cd frontend && npm run dev     # http://localhost:5173
```

El flujo de recetas es accesible tras el login por PIN (reutiliza la auth de 001).

## Escenarios de validación (mapeados al spec)

### V1 — Calcular faltante "50 ajiacos" (US1, P1)
1. Login por PIN → elegir **cocina/bodega** (tarjeta, FR-000).
2. Elegir el plato **Ajiaco** → declarar **50** porciones con el teclado.
3. Ver el resumen: solo los insumos con faltante > 0, con su cantidad.
4. Confirmar con **Sí** → se genera la requisición (no ejecuta compra).
- **Esperado**: `faltante = max(0, receta×50 − stock)` por insumo; los insumos con stock
  suficiente no aparecen; < 20 s sin escribir texto (SC-001, SC-002).

### V2 — "No hace falta pedir nada" (FR-006)
1. Elegir un plato/porciones cuyos insumos ya tengan stock suficiente.
- **Esperado**: mensaje explícito "no hace falta pedir nada", no una lista vacía.

### V3 — Ingrediente fuera de catálogo (US2, P2)
1. Elegir un plato cuya receta incluya un ingrediente no presente en el catálogo.
- **Esperado**: alerta señalando ese ingrediente; el faltante del resto se calcula igual
  (SC-003).

### V4 — Anomalía de porciones (US3, entrada / FR-011)
1. Declarar un plato con histórico de porciones, primero un valor normal, luego uno atípico
   (p. ej. 500 en vez de 50).
- **Esperado**: alerta y confirmación extra solo en el caso atípico (SC-004).

### V5 — Anomalía de pedido por insumo (US3, salida / FR-018)
1. Provocar que el pedido calculado de un insumo con histórico (p. ej. cebolla ~9 kg) resulte
   muy alto (p. ej. ~90 kg) por porciones altas o stock bajo.
- **Esperado**: alerta "normalmente se piden ~9 kg de cebolla; hoy ~90 kg" antes de confirmar
  (SC-004b) — el ejemplo literal del reto.

### V6 — Duplicado de plato en sesión (FR-013)
1. Declarar el mismo plato dos veces en la sesión/día.
- **Esperado**: pregunta sumar porciones o reemplazar.

### V7 — Reporte pedido vs. usado (US4, P3)
1. Con requisiciones generadas y consumo simulado, abrir el reporte de la bodega/periodo.
- **Esperado**: por insumo, pedido/usado/diferencia y clasificación
  (subutilizado/sobrepedido/dentro de lo esperado); insumos sin consumo marcados `sin_dato`
  (SC-006).

## Pruebas automatizadas (acotadas)

```bash
cd backend && npm test    # Vitest: domain/requisition, report, anomaly (porciones y pedido)
```

## Contratos de referencia

- REST: [contracts/rest-api.md](./contracts/rest-api.md)
- Modelo de datos: [data-model.md](./data-model.md)
- Depende de 001: [../001-captura-inventario-guiada/plan.md](../001-captura-inventario-guiada/plan.md)
