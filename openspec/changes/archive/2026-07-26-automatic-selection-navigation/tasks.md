# Tasks: Automatic Selection Navigation

## Review Workload Forecast

| Field | Value |
|---|---|
| Estimated changed lines | Pending Phase 10: 180–300 human-authored lines |
| 400-line budget risk | Low |
| Chained PRs recommended | No |
| Suggested split | One reviewable work unit: selector + accessible full-view UI + tests |
| Delivery strategy | exception-ok (retained from completed baseline) |
| Chain strategy | size-exception (historical baseline only) |

Decision needed before apply: No
Chained PRs recommended: No
Chain strategy: size-exception
400-line budget risk: Low

The generated-fixture exception is historical; Phase 10 is one work unit and does not modify generated data.

## Completed Baseline (29/29)

Detailed evidence remains in `apply-progress.md` and prior verification reports.

| Phase | Completed tasks | Auditable result |
|---|---|---|
| 1–4 | [x] 1.1–4.4 | Data, catalog, reducer, UI, and tests |
| 5–8 | [x] 5.1–8.3 | Verification, mobile density/scroll, and provenance |

## Phase 9: Full-Viewport Application Shell

- [x] 9.1 **RED:** Extend `frontend/src/App.test.tsx` with responsive acceptance/static coverage proving `.app-shell`/`.tablet-frame` fill phone, small/medium/large tablet, and desktop viewports with no outer padding, max-size/min-height cap, frame border/radius/shadow, or document overflow.
- [x] 9.2 **GREEN/REFACTOR:** Update `frontend/src/styles.css` so `.app-shell` and `.tablet-frame` are full-width/full-height surfaces at every breakpoint; remove decorative device framing and fixed 1180×760/min-620 assumptions while preserving context/screen calculations, safe areas, single mobile scrolling, tablet inner scrolling, and internal hierarchy.
- [x] 9.3 **VERIFY:** Run data, tests, lint, TypeScript, build, and browser QA at 390×844, 768×1024, 1024×768, 1180×820, and 1366×768; prove frame rect equals viewport, border/radius/shadow/padding are zero, document overflow is zero, usable content expands, flows pass, and console errors are zero.
- [x] 9.4 **BASELINE REALIGNMENT (RED → GREEN/REFACTOR → VERIFY):** Replace stale Phase 9 `App.test.tsx` contracts with the approved `min-height: 100dvh`, browser-owned document scrolling, accessible product-group metadata, and read-only custom-keypad quantity behavior; add the smallest visible `.quantity-box:focus-within` treatment; then require the focused App suite and full frontend suite to pass before Phase 10 begins.

## Phase 10: Session Count Summary

- [x] 10.1 **RED:** Add failing `frontend/src/countSummary.test.ts` and `frontend/src/App.test.tsx` cases for the four session-wide metrics, repeated events, available/unavailable stock differences, mixed-unit non-aggregation, accessible “Ver resumen” navigation, empty state, return action, and exact active-step/draft preservation; capture RED with `cd frontend && npm test -- --run`.
- [x] 10.2 **GREEN/REFACTOR:** Add pure summary derivation in `frontend/src/countSummary.ts`, convert the header count pill in `frontend/src/App.tsx` into an accessible total/“Ver resumen” button, and add the responsive full in-app summary in `frontend/src/styles.css` without reducer actions, record mutation, or edit/delete/export/persistence features.
- [x] 10.3 **VERIFY:** Run `cd frontend && npm run data:check`, `npm test -- --run`, `npm run lint`, `npx tsc -b`, and `npm run build`; perform focused phone/tablet browser QA for populated and empty summaries, draft-preserving round trips, repeated events, contexts, anomaly labels, missing stock, focus, and zero console errors.
