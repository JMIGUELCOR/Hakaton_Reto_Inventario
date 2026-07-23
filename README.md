# Reto Hotelería — Captura Inteligente de Inventarios

Solución al reto de **captura inteligente en la toma de inventarios** (Hackathon Colsubsidio
x 30X), desarrollada con **Spec-Driven Development (SpecKit)**.

> **Misión:** quitarle fricción y error a la toma física de inventario para que lo contado
> entre limpio al sistema desde la primera vez.

## La idea en una frase

Una app para **tablet corporativa** que reemplaza el "papel + digitar" por un flujo guiado de
**selección visual (tipo Kahoot)** con validación por IA, para que el operario cuente sin
escribir, sin recordar códigos y sin ambigüedades — y para que el chef calcule qué pedir a
partir de recetas estándar.

## Cómo se ve un buen resultado (criterios del reto) → dónde se resuelve

| # | Criterio | Feature |
|---|----------|---------|
| 1 | Captura más natural | `001` · flujo de 5 pasos + escaneo + **doble captura por voz** |
| 2 | Cero ambigüedad (kilos vs. gramos) | `001` · unidad por ícono restringida por producto |
| 3 | Detecta anomalías antes de guardar (9→90) | `001` (conteo) + `002` (porciones y pedido) |
| 4 | Usa recetas estándar (50 ajiacos → qué pedir) | `002` · requisición por recetas |
| 5 | Reportes (pedido vs. usado, subutilizados, sobrepedidos) | `002` · reportes |

## Estructura del repositorio

```text
.specify/memory/constitution.md      # Constitución del proyecto (6 principios, v1.2.0)
specs/
├── 001-captura-inventario-guiada/   # Captura física de inventario (base)
│   ├── spec.md · plan.md · research.md · data-model.md
│   ├── contracts/ (rest-api, realtime-events)
│   └── quickstart.md · checklists/
└── 002-requisicion-por-recetas/     # Requisición por recetas + reportes
    ├── spec.md · plan.md · research.md · data-model.md
    ├── contracts/ (rest-api)
    └── quickstart.md · checklists/
contexto/                            # Insumos del reto + evolución de la solución
```

## Stack previsto (ver `plan.md`)

- **Frontend:** React 18 + Vite (UI táctil de tarjetas grandes), Web Speech API (voz),
  escaneo de código de barras.
- **Backend:** Node.js + Express + Socket.IO (sesión de conteo en tiempo real por bodega).
- **Datos:** SQLite, sembrado desde `contexto/BODEGAS Y STOCK.xlsx`.
- **Lógica de IA:** determinística (catálogo, unidades, anomalías, duplicados).

## Estado

Especificación y planeación completas (SpecKit: constitución → specify → clarify → plan).
Siguiente paso: `/speckit.tasks` → implementación. Ver [`contexto/Evolucion_Solucion_SpecKit.md`](contexto/Evolucion_Solucion_SpecKit.md)
para la bitácora de cómo se refinó la solución desde el borrador inicial.
