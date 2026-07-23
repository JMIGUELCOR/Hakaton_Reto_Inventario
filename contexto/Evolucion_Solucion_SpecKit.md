# De `Solucion_borrador.docx` a la especificación SpecKit
### Cómo cambió y se refinó la solución del Reto Hotelería

**Fecha:** 2026-07-23
**Método:** Spec-Driven Development con SpecKit (constitución → specify → clarify → plan)
**Artefactos generados:** `.specify/memory/constitution.md`, `specs/001-captura-inventario-guiada/`, `specs/002-requisicion-por-recetas/`

---

## 1. Punto de partida: qué proponía el borrador

`Solucion.docx` planteaba la idea central, ya sólida en su intención:

- Un **asistente inteligente** para la toma de inventarios que combina **interfaz visual
  (botones grandes tipo Kahoot)** con **IA conversacional**.
- Filosofía: **reducir la carga cognitiva** del operario; que el sistema decida por él lo
  máximo posible.
- Flujo de 5 pasos: **almacén → producto → cantidad → unidad → confirmación por IA**.
- **Descartó la voz como canal único** (bodegas ruidosas, nombres parecidos, palabras
  ambiguas), proponiendo selección visual + confirmación conversacional.
- Cuatro validaciones de IA: **catálogo, unidades permitidas, histórico (anomalías) y
  duplicados**.
- Mencionaba "**aprendizaje inteligente**", "**validación doble**" y funcionalidades
  futuras (cámara, códigos, manos libres, panel de estadísticas).

**Naturaleza del documento:** una propuesta narrativa y conceptual — el *qué* y el *porqué*,
sin requisitos verificables, sin modelo de datos, sin contratos, sin criterios medibles ni
manejo explícito de casos límite. Ese es exactamente el vacío que llenó SpecKit.

---

## 2. Qué añadió el proceso SpecKit (visión general)

| Dimensión | `Solucion_borrador.docx` | Especificación SpecKit |
|-----------|--------------------------|------------------------|
| Formato | Prosa conceptual | Requisitos `MUST` numerados y testeables (FR-xxx) |
| Gobernanza | Filosofía implícita | **Constitución** con 6 principios no negociables + versionado |
| Verificabilidad | Ninguna métrica | **Criterios de éxito medibles** (SC-xxx, %, segundos) |
| Casos límite | No tratados | **Edge cases** explícitos por historia |
| Datos | "se apoya en el catálogo" | **Modelo de datos** (tablas, claves, identidad) sembrado desde `BODEGAS Y STOCK.xlsx` |
| Interfaces | No definidas | **Contratos** REST + eventos realtime |
| Decisiones abiertas | Ambiguas | **Clarificaciones** registradas (identidad de producto, concurrencia, PIN, umbrales…) |
| Alcance | "captura de inventario" | Dividido en **2 features**: 001 captura + 002 requisición por recetas |

---

## 3. Refinamientos concretos (dónde el borrador cambió o creció)

### 3.1 De "reduce la carga cognitiva" a principios ejecutables
El borrador decía que el objetivo era reducir la carga cognitiva. SpecKit lo convirtió en la
**constitución del proyecto** con 6 principios que actúan como filtro de toda decisión:

1. Carga cognitiva cero sobre flexibilidad técnica.
2. La IA asiste, no decide (nunca guarda sin confirmación "Sí").
3. Selección visual, cero formularios ni escritura manual.
4. Una decisión por pantalla.
5. Alcance acotado de la IA: solo las 4 funciones.
6. Ritmo de hackathon: demo funcional en 5 días.

### 3.2 Identidad de producto (dato que el borrador no resolvía)
El borrador asumía que "la IA conoce todos los productos". SpecKit enfrentó el dato real: en
`BODEGAS Y STOCK.xlsx` **cientos de artículos no tienen ID** (`Nr.Artículo`). Se definió la
regla: **ID cuando existe; nombre normalizado como respaldo** (para validar catálogo,
unidades, anomalías y duplicados).

### 3.3 Búsqueda en catálogos grandes → escaneo de código de barras
Ante bodegas con cientos de referencias, se añadió el **escaneo de código de barras** como
vía rápida (con navegación visual de respaldo), evitando romper el principio de "cero
escritura".

### 3.4 "Validación doble" → definida y ampliada con VOZ
El borrador mencionaba "validación doble" de forma vaga. SpecKit:
- Primero la interpretó como *resumen del sistema + alerta de anomalía*.
- Luego, por decisión del equipo, la elevó a lo que el borrador insinuaba en su Paso 5:
  **doble captura cruzada por voz** — el operario dice la cantidad en voz alta, el sistema la
  transcribe y la **coteja contra lo digitado en la tablet**; si difieren ("nueve" vs. 90),
  alerta antes de guardar. La voz quedó como **canal secundario de verificación** (no único),
  con degradación elegante. Esto motivó la enmienda de la constitución a **v1.2.0**.

### 3.5 Anomalías: de ejemplo a regla operable
El borrador daba el ejemplo "9 vs. 90". SpecKit lo volvió regla:
- Umbral calibrable (±50 % o cambio de orden de magnitud).
- **Requiere ≥ 6 meses de histórico** por producto/bodega para activarse (dato aportado por
  el cliente); antes de eso, la función permanece inactiva para ese producto.
- **Atajo de MVP:** el histórico base se precarga/simula desde `BODEGAS Y STOCK.xlsx`.

### 3.6 Concurrencia y trazabilidad (lo que el borrador no contemplaba)
- **Varios operarios a la vez**: en bodegas distintas (sesiones paralelas) y en la **misma
  bodega** (sesión compartida en tiempo real entre tablets).
- **Login por PIN**: para evitar que un operario registre a nombre de otro (riesgo de fraude
  / descuadre mal atribuido) — más fuerte que "seleccionar el nombre".

### 3.7 Salida lista para el ERP
Se concretó el "endpoint limpio para el ERP": exportación en el formato que espera
**Oracle My Inventory** (`Nr.Artículo, cantidad, unidad`), **sin integración real** (fuera de
alcance).

### 3.8 Alcance nuevo: recetas y reportes (feature 002)
El brief actualizado de "cómo se ve un buen resultado" incorporó dos criterios que el
borrador no cubría y que originalmente estaban *fuera de alcance*:
- **Requisición por recetas**: "50 ajiacos" → receta × porciones − stock = **qué pedir**.
- **Reportes**: pedido vs. usado, insumos subutilizados y sobrepedidos.

Esto generó el **feature 002** y una enmienda de la constitución (**v1.1.0**) que retiró
"recetas/menús" de *Fuera de alcance* y aclaró que el cálculo de requisición es
**determinístico**, no una 5ª función de IA. Además se añadió una **segunda capa de
anomalía** sobre la cantidad de pedido por insumo (el ejemplo literal "9 kg de cebolla → 90").

---

## 4. Trazabilidad: los 5 criterios de "buen resultado"

| # | Criterio del reto | Dónde queda resuelto en SpecKit |
|---|-------------------|--------------------------------|
| 1 | Captura más natural | 001 · flujo de 5 pasos por tarjetas + escaneo + **doble captura por voz** (US5) + confirmación conversacional |
| 2 | Cero ambigüedad (kilos vs. gramos) | 001 · US2, FR-006/FR-007 (unidad por ícono restringida por producto) + voz cruzada (US5) |
| 3 | Detecta anomalías antes de guardar (9→90) | 001 · US3/FR-010/FR-011 (conteo) · 002 · FR-011 (porciones) + **FR-018** (pedido por insumo) |
| 4 | Usa recetas estándar (50 ajiacos) | 002 · US1, FR-000–FR-008 |
| 5 | Reportes (pedido vs. usado, subutilizados, sobrepedidos) | 002 · US4, FR-015–FR-017 |

---

## 5. Evolución de la constitución (bitácora de versiones)

- **v1.0.0** — Ratificación: 6 principios + dominio + gobernanza, a partir del borrador y el
  contexto del reto.
- **v1.1.0** — Recetario como fuente de verdad; requisición por recetas dentro de alcance;
  cálculo de requisición aclarado como determinístico (no 5ª función de IA).
- **v1.2.0** — Voz admitida como **canal secundario de doble captura/verificación** (no
  único); speech-to-text tratado como modalidad de entrada (como el escaneo), no como nueva
  función de IA. Corrige la lectura previa que trataba la confirmación como solo texto.

---

## 6. Lo que se mantuvo intacto del borrador

El proceso **no reemplazó** la idea del borrador; la hizo ejecutable. Se conservaron sin
cambios:
- La interfaz visual tipo Kahoot con botones grandes.
- El flujo de 5 pasos.
- La filosofía de reducir la carga cognitiva.
- El rechazo de la voz como canal **único**.
- Las 4 funciones de IA (catálogo, unidades, anomalías, duplicados).
- El foco en "info limpia lista para el ERP".

---

## 7. Estado y siguientes pasos

- **Especificado y planeado** (spec + plan + data-model + contratos + quickstart): features
  001 y 002.
- **Checklists de calidad**: 001 → 16/16 (4 pasadas de validación); 002 → 16/16 (3 pasadas).
- **Pendiente**: `/speckit.tasks` (desglose de tareas) → `/speckit.implement`.
- **Recomendación de alcance (Principio VI)**: implementar primero **US1 de 001** (flujo
  táctil demostrable) y añadir por capas voz, anomalías, concurrencia y el feature 002, para
  no comprometer la demo de 5 días.

---

> **Resumen en una frase:** `Solucion_borrador.docx` aportó la visión correcta; SpecKit la
> convirtió en requisitos verificables, resolvió las ambigüedades que el borrador no tocaba
> (identidad de producto, concurrencia, PIN, umbrales, doble captura por voz), amplió el
> alcance a recetas y reportes, y dejó todo trazado contra los 5 criterios de éxito del reto.
