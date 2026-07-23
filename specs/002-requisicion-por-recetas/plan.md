# Implementation Plan: Requisición de Compra Basada en Recetas

**Branch**: `002-requisicion-por-recetas` | **Date**: 2026-07-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/002-requisicion-por-recetas/spec.md`

## Summary

Extensión de la misma app web/tablet (feature 001) para **calcular qué hace falta pedir** a
partir de recetas estándar: el colaborador elige cocina/bodega → plato → porciones, y el
sistema calcula insumos necesarios (receta × porciones), los compara contra el stock actual
capturado en el inventario (001) y muestra **solo el faltante** — sin ejecutar compra real.
Reutiliza las funciones de la constitución: validar catálogo (ingredientes existen), detectar
anomalías **en dos capas** (porciones declaradas y cantidad de pedido por insumo) y prevenir
duplicados (misma declaración de plato). Genera además reportes de valor agregado: pedido
vs. usado, subutilizados y sobrepedidos. Para el MVP, recetario, histórico de pedidos y datos
de consumo se precargan/simulan desde datos de ejemplo derivados de `BODEGAS Y STOCK.xlsx`.

## Technical Context

**Language/Version**: TypeScript 5.x (mismo stack que 001: Node 20 + React 18 + Vite).

**Primary Dependencies**: Reutiliza el backend Express/SQLite y el frontend React de 001.
Añade módulos de dominio (`requisition.ts`, `report.ts`) y pantallas de flujo de recetas. No
introduce dependencias nuevas relevantes.

**Storage**: SQLite (misma base `data/inventario.db`). Tablas nuevas: `platos`,
`ingredientes_receta`, `declaraciones_preparacion`, `requisiciones`,
`lineas_requisicion`, `historico_pedidos`, `registros_uso`. Reutiliza `bodega`, `producto`,
`operario`, `unidad_por_producto` de 001.

**Testing**: Vitest sobre la lógica crítica: cálculo de requisición (receta × porciones −
stock, sin negativos), validación de ingredientes en catálogo, anomalía de porciones y de
pedido, y clasificación del reporte (subutilizado/sobrepedido/sin dato).

**Target Platform**: Igual que 001 (tablet corporativa, navegador, internet disponible).

**Project Type**: Web application (extiende la de 001, no crea una nueva).

**Performance Goals**: Cálculo de faltante para un plato en < 20 s de interacción (SC-001);
el cálculo en sí es O(nº ingredientes), instantáneo.

**Constraints**:
- Cero escritura de texto libre; selección visual de cocina/plato + teclado numérico para
  porciones (Principios III/IV).
- No ejecuta compra/pedido/pago real (FR-008): solo produce un registro de requisición.
- La IA no genera la requisición sin "Sí" explícito (Principio II / FR-007).
- Anomalías (porciones y pedido) requieren ≥ 6 meses de histórico; simulado en MVP.

**Scale/Scope**: Recetario simulado (p. ej. 5–15 platos con 3–10 ingredientes cada uno,
mapeados a productos reales del catálogo). Reutiliza las ~1.405 referencias de 001 como
insumos.

## Constitution Check

*GATE: Debe pasar antes de Phase 0. Re-evaluado tras Phase 1.*

Constitución vigente: **v1.1.0** (incluye el recetario como fuente de verdad y aclara que el
cálculo de requisición es determinístico, no una 5ª función de IA).

| Principio | ¿Cómo lo cumple el plan? | Estado |
|-----------|--------------------------|--------|
| I. Carga cognitiva cero | Flujo de tarjetas (cocina → plato) + teclado numérico (porciones); el sistema calcula, el usuario no. | ✅ PASS |
| II. La IA asiste, no decide | El faltante y las alertas se muestran; la requisición se genera solo tras "Sí" (FR-007). | ✅ PASS |
| III. Selección visual, cero escritura | Cocina y plato por tarjeta; porciones por teclado numérico. | ✅ PASS |
| IV. Una decisión por pantalla | Pantallas separadas: cocina, plato, porciones, resumen/confirmación. | ✅ PASS |
| V. Alcance acotado de la IA | Solo se usan catálogo (ingredientes) y anomalías (porciones + pedido). El cálculo receta×porciones−stock es determinístico (nota de alcance de la constitución). | ✅ PASS |
| VI. Ritmo de hackathon | Reutiliza toda la infraestructura de 001; recetario/consumo simulados. Riesgo: es el 2º feature encima de un alcance ya grande. | ⚠️ RIESGO — ver Complexity Tracking |

**Gate**: PASS. Depende de que 001 provea catálogo, stock, auth y motor de anomalías.

## Project Structure

### Documentation (this feature)

```text
specs/002-requisicion-por-recetas/
├── plan.md              # Este archivo
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── rest-api.md      # Endpoints de recetas, requisición y reportes
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

Extiende la base de 001. Solo se listan las adiciones:

```text
backend/
├── src/
│   ├── db/
│   │   ├── schema.sql            # + tablas de recetas/requisición/reportes
│   │   └── seed-recetas.ts       # Siembra recetario, histórico de pedidos y consumo (MVP)
│   ├── domain/
│   │   ├── requisition.ts        # receta × porciones − stock (sin negativos)
│   │   ├── anomaly.ts            # (reutilizado de 001) aplicado a porciones y a pedido
│   │   └── report.ts            # pedido vs. usado, subutilizado/sobrepedido/sin dato
│   └── api/
│       ├── recetas.ts           # platos + ingredientes
│       ├── requisiciones.ts     # calcular/validar/confirmar requisición
│       └── reportes.ts          # reporte pedido vs. usado
└── tests/
    └── domain/                   # requisition, report, anomaly-pedido

frontend/
├── src/
│   ├── screens/
│   │   ├── KitchenPick.tsx       # cocina/bodega (reusa patrón de WarehousePick)
│   │   ├── DishPick.tsx          # plato (tarjetas del recetario)
│   │   ├── PortionsStep.tsx      # porciones (+/- y teclado)
│   │   └── RequisitionSummary.tsx # faltantes + alertas + Sí/No
│   └── screens/ReportView.tsx    # reporte pedido vs. usado
```

**Structure Decision**: 002 no crea proyecto nuevo; añade módulos de dominio, endpoints y
pantallas sobre la app de 001. `anomaly.ts` se reutiliza tal cual (se le pasa el histórico de
porciones o el de pedidos según la capa). `catalog.ts` de 001 valida los ingredientes.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|--------------------------------------|
| Segunda capa de anomalía (pedido por insumo, FR-018) | Fidelidad al criterio del reto "9 kg de cebolla → 90" sobre lo que se pide, no solo sobre la entrada. | Solo anomalía de porciones: no captura pedidos atípicos por stock bajo/receta. El usuario pidió explícitamente añadirla. Se acota reutilizando el motor de 001 con otro histórico. |
| Datos simulados (recetario, histórico de pedidos, consumo) | No existe recetario real ni registro de consumo; sin ellos no hay feature demostrable. | Esperar datos reales: imposible en 5 días. Se precargan desde datos de ejemplo derivados del Excel; la lógica es idéntica con datos reales. |
| Reportes pedido vs. usado (Historia 4, P3) | Criterio de éxito "suma puntos" del reto. | Omitir reportes: se pierde el criterio 5. Se marca P3 (después del núcleo) y depende de datos de consumo simulados. |
