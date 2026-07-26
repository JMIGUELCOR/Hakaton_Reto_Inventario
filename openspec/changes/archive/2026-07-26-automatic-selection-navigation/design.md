# Design: Automatic Selection Navigation

## Technical Approach

Keep the MVP frontend-only and the reducer-owned flow `warehouse → source → catalog → quantity → review → success`. Add a full in-app summary as presentation state above that flow: opening or closing it changes only the rendered view, so reducer state, the active step, and any draft remain intact. Pure selectors join confirmed records to existing catalog indexes for session metrics and event rows.

## Architecture Decisions

| Decision | Alternatives | Rationale |
|---|---|---|
| Generate `frontend/src/data/stock-erp.generated.json` from `contexto/stock-erp.json` with a Node script | Import outside Vite root; parse XLSX in browser; handcraft arrays | A source-local JSON import works with existing `resolveJsonModule`, avoids Vite filesystem/deploy coupling and runtime fetch/XLSX cost, and remains auditable. The script validates then writes stable JSON; `predev`, `prebuild`, and `pretest` prevent drift. |
| Reducer with guarded events | Navigation in effects; router; multiple independent state hooks | Processing `SELECT_*` only in its expected step makes a duplicate event or StrictMode re-render a no-op and advances exactly once. |
| Normalize once into indexed maps | Repeated array joins during render | `Map` indexes join 1,413 source rows to 1,048 identities efficiently without changing source order or provenance. |
| Keep warehouse and base as separate IDs | Infer a warehouse/base mapping | The workbook explicitly marks the relationship `independent-unconfirmed`; only the chosen base filters products. |
| Keep summary visibility outside `countFlowReducer` | Add a reducer step; modal; route reset | The summary is navigation, not a count transaction. App-local view state preserves the reducer instance and exact draft while providing a full application surface. |
| Derive rows and metrics without quantity totals | Mutate records; aggregate by product | Pure derivation preserves session order and repeated events. Count/reference metrics avoid false arithmetic across incompatible units. |

## Data Flow

`BODEGAS Y STOCK.xlsx → contexto/stock-erp.json → generated JSON → catalog indexes`

`countFlow.confirmed + catalog indexes → countSummary selectors → full summary view`

The header button toggles `capture | summary` presentation state. Neither direction dispatches a reducer action. Metrics use `confirmed.length`, unique `productId` values, available `referenceStock !== quantity`, and `anomalyConfirmed`. Event rows preserve confirmation order and carry their own unit; unavailable stock/difference stays explicit.

Initialization fails closed unless counts are 48 warehouses, 8 bases, and 1,048 references and every stock reference resolves. Display combines identity with only the selected base’s stock and provenance.

## File Changes

| File | Action | Purpose |
|---|---|---|
| `frontend/{package.json,vite.config.ts}` | Modify | Vitest/RTL and deterministic data hooks. |
| `frontend/scripts/`, `frontend/src/data/` | Create | Generate, validate, type, and index the auditable catalog. |
| `frontend/src/countFlow.ts` | Create | Reducer, guarded transitions, reset/save invariants. |
| `frontend/src/countSummary.ts` | Create | Pure metric and event-row derivation from confirmed records and catalog lookups. |
| `frontend/src/App.tsx` | Modify | Render warehouse/source/product flow and explicit actions from reducer/catalog. |
| `frontend/src/styles.css` | Modify | Sticky context bar plus responsive summary button, metrics, event list, empty state, and return action. |
| `frontend/src/countSummary.test.ts` | Create | Metric, repeated-event, missing-stock, and mixed-unit selector coverage. |
| `frontend/src/{data/stockCatalog,countFlow,App}.test.ts(x)` | Create/Modify | Existing coverage plus accessible navigation and exact draft-preservation integration tests. |

## Interfaces / Contracts

```ts
type CountSummaryMetrics = { confirmedRecords: number; uniqueProductReferences: number; differingFromReferenceStock: number; confirmedAnomalies: number };
type CountSummaryEvent = { recordId: string; productName: string; productReference: string; quantity: number; unit: string; expectedStock: number | null; difference: number | null; warehouseName: string; inventoryBaseName: string; anomalyConfirmed: boolean };
```

Changing source/context clears dependent draft data but not `confirmed`; explicit session reset may clear counts. Save appends once per draft ID. Missing identity is excluded, never synthesized. Summary derivation is read-only: difference is `quantity - referenceStock` only when available, anomaly uses `anomalyConfirmed`, and labels come from catalog indexes.

## Responsive UI

Keep the sticky context bar, ≥44px targets, visible focus, safe areas, and reduced motion. The application shell and surface use `min-height: 100dvh`, not a fixed viewport height, so content can grow beyond the viewport and the browser document owns vertical scrolling. Do not add a named nested scroll region for the capture lists. The summary replaces the capture surface and has its own return action; it is not a dialog.

## Testing Strategy

Strict RED → GREEN → REFACTOR uses `cd frontend && npm test -- --run`. Add failing selector tests for metrics, repeats, unavailable stock, and mixed units, plus RTL tests for button semantics, full/empty views, return, and draft preservation. Then run the full suite, lint, TypeScript, build, and responsive browser QA.

## Migration / Rollout

No migration required. Roll out the summary as one reviewable work unit. Roll back its selector, App view, styles, and tests together without changing the reducer, workbook, or confirmed-record format.

## Open Questions

None.
