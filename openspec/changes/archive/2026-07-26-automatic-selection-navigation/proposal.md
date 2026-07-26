# Proposal: Automatic Selection Navigation

## Intent
Deliver a frontend-only React MVP that reduces repetitive counting clicks while preserving explicit actions. Operators can inspect the session without abandoning or mutating an active capture.

## Scope
### In Scope
- Auto-advance warehouse → inventory base → product; keep review, correction, save, context changes, and anomaly confirmation explicit.
- Use workbook-derived `contexto/stock-erp.json`: 48 warehouses, 8 bases, 1,048 references, base-specific stock, provenance, and `independent-unconfirmed` warehouse/base semantics.
- Show persistent warehouse, source, and confirmed-count context.
- Replace the count pill with an accessible total/“Ver resumen”/arrow button opening a full in-app view, not a modal or reducer step.
- Preserve the exact capture step and draft across summary open/return.
- Summarize the whole in-memory session across contexts: confirmed records, unique references, records differing from available stock, and confirmed anomalies.
- Show every event, including repeats, with product name/reference, quantity/unit, available expected stock/difference, warehouse, base, and anomaly state.
- Provide empty and return states; never aggregate incompatible units.

### Out of Scope
Edit, delete, export, persistence, user/timestamp attribution, backend/API/database, realtime, authentication, ERP/production sync, and browser XLSX parsing.

## Capabilities
### New Capabilities
- `stock-source-selection`: Select an independent base and expose workbook-derived stock.
- `persistent-count-context`: Show progressive context and a non-destructive session summary.

### Modified Capabilities
- `inventory-count-navigation`: Auto-navigate safe selections only.
- `product-identification`: Separate workbook identity from expected stock.

## Approach
Keep confirmed events in the reducer but summary visibility in App presentation state. Pure selectors derive metrics and rows from `confirmed` plus catalog indexes without merging quantities. Opening/closing the summary dispatches no reducer transaction. Extend existing Vitest/RTL coverage under strict RED → GREEN → REFACTOR.

## Affected Areas
| Area | Impact |
|---|---|
| `frontend/src/App.tsx` | Flow, header button, full summary |
| `frontend/src/countSummary.ts` | Pure summary derivation |
| `frontend/src/styles.css` | Responsive summary UI |
| `frontend/src/*.test.ts(x)` | Selector and interaction coverage |

## Risks
| Risk | Mitigation |
|---|---|
| Mixed units or repeats mislead | Keep event rows; use count/reference metrics, not quantity totals |
| Summary destroys draft | View state stays outside reducer; integration-test round trip |
| Missing stock implies false difference | Show unavailable; compute only with a baseline |

## Rollback Plan
Revert summary selectors, view, styles, and tests together; keep reducer records and source data unchanged.

## Dependencies
Generated catalog, reducer, Vitest, RTL, and `user-event`.

## Success Criteria
- [ ] Workbook reconciliation, provenance, and safe navigation remain correct.
- [ ] Summary navigation is accessible and preserves the exact step/draft.
- [ ] Four metrics and every event are correct across contexts, repeats, missing stock, mixed units, and anomalies.
- [ ] Tests, lint, TypeScript, and production build pass without new backend/network/XLSX dependencies.
