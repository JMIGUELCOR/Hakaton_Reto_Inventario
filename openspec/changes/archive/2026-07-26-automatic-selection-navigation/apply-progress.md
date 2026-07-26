# Apply Progress: Automatic Selection Navigation

## Status

- Result: **Phase 10 verified GREEN**
- Mode: **Strict TDD**
- Delivery: **single branch with accepted `size:exception`**
- Progress: **36/36 tasks complete**
- Work units: data pipeline → catalog/reducer → UI/integration → verification remediation → mobile catalog density → base-provenance remediation → mobile scroll-surface remediation → full-viewport application shell → baseline contract realignment
- Next recommended phase: **sdd-archive**

Phase 10 automated and browser verification are green. `verify-report.md` records the final evidence, task 10.3 is complete, and the change is ready for archive.

## Completed Tasks

### Data Foundation

- [x] 1.1 Configure Vitest, React Testing Library, user-event, jest-dom, and jsdom.
- [x] 1.2 Add a failing deterministic data test that reconciles 1,407 and 1,413.
- [x] 1.3 Add the fixture generator and audited reconciliation document.
- [x] 1.4 Generate and validate 48 warehouses, 8 bases, 1,048 identities, 1,413 source rows, and 260 missing article numbers.
- [x] 1.5 Add deterministic predev, pretest, and prebuild hooks without a runtime XLSX parser.

### Catalog

- [x] 2.1 Add catalog reconciliation, provenance, filtering, empty-state, and missing-identity tests.
- [x] 2.2 Add typed raw/normalized contracts and a fail-closed catalog.
- [x] 2.3 Add stable `Map` indexes and source-specific selectors that preserve source order.

### Flow State

- [x] 3.1 Add reducer tests for guarded transitions, duplicate no-ops, resets, switching, idempotent save, and anomaly confirmation.
- [x] 3.2 Add the guarded count-flow reducer with explicit consequential actions.
- [x] 3.3 Isolate selectors/helpers and retain confirmed records across context resets.

### UI Integration

- [x] 4.1 Add React Testing Library coverage for three auto-advances, progressive context, empty sources, identity/stock separation, correction, switching, anomaly confirmation, and focus return.
- [x] 4.2 Replace handcrafted demo arrays with catalog/reducer wiring and a visible fail-closed data state.
- [x] 4.3 Add sticky responsive context, accessible touch targets, modal focus handling, dark/light tokens, safe areas, and reduced-motion support.
- [x] 4.4 Run deterministic checks, all tests, lint, TypeScript, production build, and runtime-integration scans.

## TDD Cycle Evidence

| Task | Test File / Command | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|---|---|---|---|---|---|---|---|
| 1.1 | `npm test -- --run` | Configuration | Existing build available; test script absent | ✅ Failed with `Missing script: test` before configuration | ✅ Vitest/RTL setup loaded and later full suite passed | ➖ Structural configuration; one output contract | ✅ Vitest restricted to `src/**/*.test.{ts,tsx}` after verification exposed Node-test double collection |
| 1.2 | `scripts/sync-stock-fixture.test.mjs` | Unit / data | N/A (new test file) | ✅ Failed with `ERR_MODULE_NOT_FOUND` for the generator | ✅ Node test runner executed the reconciliation behavior | ✅ Current rows, sequenced rows, delta, and trailing-row shape asserted | ✅ Shared audit helpers extracted |
| 1.3 | `scripts/sync-stock-fixture.test.mjs` | Unit / data | 1.2 RED captured before implementation | ✅ Generator and validation API did not exist | ✅ 3/3 data tests passed after generator implementation | ✅ Valid source and row-count drift paths covered | ✅ Error labels and deterministic audit generation clarified |
| 1.4 | `scripts/sync-stock-fixture.test.mjs` | Unit / data | 3/3 data tests green before fixture emission | ✅ Tests required exact counts before generated output existed | ✅ Generated fixture passed 48/8/1,048/1,413/260 invariants | ✅ Valid totals and mutated 1,412-row failure covered | ✅ Stable serializer and `--check` mode added |
| 1.5 | `scripts/sync-stock-fixture.test.mjs` | Unit / config | 3/3 data tests green | ✅ Hook assertions failed because `data:sync`, `data:check`, and pre-hooks were absent | ✅ 4/4 Node tests passed after scripts were added | ✅ Hooks and prohibited XLSX dependencies asserted | ✅ Node data tests and Vitest tests separated |
| 2.1 | `src/data/stockCatalog.test.ts` | Unit | Data checks 4/4 green | ✅ Failed because `stockCatalog` did not exist | ✅ Catalog test file executed after implementation | ✅ Five cases cover valid, provenance, filtering, empty, and failure paths | ✅ Test data uses the generated fixture plus one isolated empty-source fixture |
| 2.2 | `src/data/stockCatalog.test.ts` | Unit | N/A (new production files) | ✅ Catalog imports unresolved before implementation | ✅ 5/5 catalog tests passed | ✅ Full fixture and empty/mutated alternatives exercised | ✅ Raw and normalized contracts separated |
| 2.3 | `src/data/stockCatalog.test.ts` | Unit | 5/5 catalog tests green | ✅ Tests required stable order and source-specific lookup | ✅ 5/5 remained green with `Map` indexes | ✅ Two bases, first-three row order, and unknown/empty results covered | ✅ Lookup maps built once during catalog creation |
| 3.1 | `src/countFlow.test.ts` | Unit | Catalog tests 5/5 green | ✅ Failed because `countFlow` did not exist | ✅ Reducer tests executed after implementation | ✅ Duplicate, correction, reset, anomaly, missing-stock, and non-positive-stock paths covered | ✅ Test helpers isolate reviewed drafts and selected context |
| 3.2 | `src/countFlow.test.ts` | Unit | N/A (new reducer file) | ✅ Reducer imports unresolved before implementation | ✅ Initial 5/5 reducer tests passed | ✅ Added separate session-reset case; final 6/6 passed | ✅ Consequential actions centralized in guarded events |
| 3.3 | `src/countFlow.test.ts` | Unit | 6/6 reducer tests green | ✅ Tests required confirmed-count retention and idempotency | ✅ 6/6 remained green after helper extraction | ✅ Context reset retains records; session reset clears them | ✅ `clearDraft`, `saveDraft`, `validQuantity`, and anomaly selector isolated |
| 4.1 | `src/App.test.tsx` | Integration | Existing demo rendered but did not meet the new spec | ✅ 6/6 initial UI tests failed against handcrafted demo flow | ✅ Final 7/7 UI tests passed | ✅ Real source, empty source, correction, reset, switch, anomaly, and data-error paths covered | ✅ Shared selection helpers and resilient accessible-name matching |
| 4.2 | `src/App.test.tsx` | Integration | Current App behavior captured by RED suite | ✅ New warehouse/source/product flow and injectable error state were absent | ✅ 6/6 tests passed after catalog/reducer wiring | ✅ Progressive context and explicit actions exercised across screens | ✅ Components/helpers extracted without reintroducing parallel local state |
| 4.3 | `src/App.test.tsx` | Integration / accessibility | 6/6 UI tests green before style refactor | ✅ Approval coverage established before replacing styles | ✅ 7/7 tests passed after responsive style refactor | ✅ Added modal focus-in/focus-return assertion | ✅ Semantic tokens, ≥44px targets, safe areas, dark mode, and reduced motion consolidated |
| 4.4 | `npm test -- --run` plus quality commands | Verification | Focused App tests 7/7 green | ✅ First full test run failed because Vitest also collected the Node `node:test` file | ✅ After narrowing Vitest include, 4/4 Node tests + 18/18 Vitest tests passed | ✅ Data check, lint, TypeScript, build, import scan, bundle scan, and dependency scan executed | ✅ Verification configuration fixed rather than bypassing the failing suite |

## Test Summary

- Node data tests: **4 passed**
- Vitest unit/integration tests: **35 passed**
- Total automated tests: **39 passed**
- Test layers: data/unit, reducer/unit, catalog/unit, React integration/accessibility
- Approval tests: App behavior, focus handling, tablet row composition, and complete product metadata preserved across responsive refactors
- Pure functions/selectors added: audit/validation/serialization helpers, catalog normalizer/indexes, reducer guards/anomaly selector

## Verification Commands

| Command | Result |
|---|---|
| `npm run data:check` | ✅ Checked 1,413 rows, 1,048 identities, and 260 missing article numbers |
| `npm test -- --run src/App.test.tsx` | ✅ Current baseline: 4/4 Node tests and 20/20 App integration tests passed |
| `npm test -- --run` | ✅ Current baseline: 4/4 Node tests and 35/35 Vitest tests passed |
| `npm run lint` | ✅ ESLint passed with no findings |
| `npx tsc -b` | ✅ TypeScript passed |
| `npm run build` | ✅ Production build passed; 34 modules transformed |
| Runtime import/integration scan | ✅ Implemented entry path contains no backend, network, database, persistence, or XLSX parser integration |
| Production bundle scan | ✅ No API, socket, WebSocket, XMLHttpRequest, or indexedDB markers |
| `npm ls xlsx exceljs --depth=0` | ✅ No runtime XLSX dependency installed |

The first full `npm test -- --run` attempt was not accepted as success: Vitest incorrectly collected the Node `node:test` data file and reported “No test suite found.” `vite.config.ts` was corrected to include only `src/**/*.test.{ts,tsx}`, and the exact command then passed.

## Data Reconciliation

- The prior **1,407** definition counts rows with a positive `sourceSequence`.
- The current **1,413** definition counts every source-specific `referenceStocks` row.
- The six-row delta is exactly six completely blank trailing workbook rows with a retained `sourceRow` and `sourceSequence: null`.
- Two additional blank rows have valid positive sequences and are included in both definitions.
- All 260 missing article numbers remain labeled `missing-article-number` and are excluded from selectable products; the implementation does not synthesize replacement identities.
- Physical warehouse and inventory base remain independent with `independent-unconfirmed`.

## Files Changed

| File | Action | Purpose |
|---|---|---|
| `frontend/package.json` | Modified | Test/data hooks and strict-TDD dependencies |
| `frontend/package-lock.json` | Modified | Locked test dependencies |
| `frontend/vite.config.ts` | Modified | Vitest jsdom/setup/include configuration |
| `frontend/scripts/sync-stock-fixture.mjs` | Created | Deterministic validation, generation, and check |
| `frontend/scripts/sync-stock-fixture.test.mjs` | Created | Data reconciliation and hook tests |
| `frontend/src/data/stock-erp.generated.json` | Created | Deterministic runtime fixture |
| `frontend/src/data/stock.types.ts` | Created | Raw and normalized contracts |
| `frontend/src/data/stockCatalog.ts` | Created | Fail-closed catalog and indexed selectors |
| `frontend/src/data/stockCatalog.test.ts` | Created | Catalog tests |
| `frontend/src/countFlow.ts` | Created | Guarded reducer and selectors |
| `frontend/src/countFlow.test.ts` | Created | Flow tests |
| `frontend/src/App.tsx` | Modified | Workbook-derived local inventory flow |
| `frontend/src/App.test.tsx` | Created | UI integration/accessibility tests |
| `frontend/src/styles.css` | Modified | Sticky responsive context and accessible visual system |
| `frontend/src/test/setup.ts` | Created | RTL matchers and cleanup |
| `contexto/STOCK_DATA_AUDIT.md` | Created | Audited 1,407-versus-1,413 reconciliation |
| `openspec/changes/automatic-selection-navigation/tasks.md` | Modified | 15/15 completion state |

## Deviations

- No product or architecture deviation. The generator validates workbook-path existence and all workbook-derived sheet/row metadata in `stock-erp.json`; it deliberately does not parse XLSX at runtime or in the browser.
- The project already contains legacy backend/socket-oriented files and dependencies. They were preserved as unrelated existing work, but the implemented entry path and production bundle do not import or include them.

## Risks

- `npm install` reported 18 dependency audit findings (2 moderate, 15 high, 1 critical). They were not auto-fixed because that could introduce unrelated breaking changes; a separate dependency-security review is recommended.
- The accepted `size:exception` remains significant because the generated JSON is large. Review it through the deterministic generator, checksum, and reconciliation evidence rather than line-by-line.
- Automated behavior/build verification is complete; no cross-browser visual-regression suite was added.

## Phase 5: Verification Remediation

### Task Status

- [x] 5.1 Added strict-TDD coverage for corrupt excluded-row provenance, invalid blank selections, responsive context preservation, missing expected stock, and capture 1–7 landmarks/actions.
- [x] 5.2 Fixed fail-closed provenance validation before identity exclusion and rejected whitespace-only warehouse/source/product transitions.
- [x] 5.3 Rebuilt all seven screens against the authoritative HTML+PNG capture contract while preserving the generated Excel catalog and explicit reducer actions.
- [x] 5.4 Replaced the prior green/dark branded reinterpretation with the approved gray canvas, white tablet, blue context/actions, yellow anomaly, and green-only success system.
- [x] 5.5 Automated verification and tablet/mobile browser visual QA passed, including final screenshot parity after removing residual invented actions.

### Phase 5 TDD Evidence

| Task | Test File / Command | Safety Net | RED | GREEN / REFACTOR |
|---|---|---|---|---|
| 5.1 | `npx vitest run src/data/stockCatalog.test.ts src/countFlow.test.ts src/App.test.tsx` | 18/18 existing Vitest tests passed before remediation | ✅ 5 failures: excluded provenance accepted, blank selection advanced, missing capture action, responsive/context landmark mismatch, capture 1 heading mismatch | ✅ Final focused suite: 23/23 |
| 5.2 | `src/data/stockCatalog.test.ts`, `src/countFlow.test.ts`, `src/App.test.tsx` | Existing reconciliation and reducer invariants remained green | ✅ Corrupt excluded row and whitespace-only warehouse selection failed | ✅ Provenance validated before exclusion; blank IDs/units rejected; unavailable expected stock saves without fabricated anomaly |
| 5.3 | `src/App.test.tsx` capture 1–7 flow | Existing explicit save/anomaly/reset tests retained | ✅ Approved headings, list role, review actions, anomaly title, and success summary were absent | ✅ Seven landmarks and consequential actions pass in one real-catalog integration flow |
| 5.4 | Approval tests + guideline/static scan | 23/23 focused tests green before final CSS cleanup | ✅ Prior verifier documented green theme, dark mode, serif display, brand shell, and mobile truncation | ✅ No banned visual markers remain; context uses normal wrapping; bounded grids/lists and mobile reflow added |
| 5.5 | Quality commands + root browser QA | 23/23 focused tests green | ✅ Final parity test first failed on the invented action row and extra quantity-screen action | ✅ Data check, 4 Node tests, 23 Vitest tests, lint, TypeScript, build, tablet/mobile capture paths, overflow measurements, and console review passed |

### Phase 5 Automated Verification

| Command | Result |
|---|---|
| `npm run data:check` | ✅ Checked 1,413 rows, 1,048 identities, and 260 missing article numbers |
| `npm test -- --run` | ✅ 4/4 Node tests + 23/23 Vitest tests (27 total) |
| `npm run lint` | ✅ ESLint passed with no findings |
| `npx tsc -b` | ✅ TypeScript passed |
| `npm run build` | ✅ Production build passed; 34 modules transformed |
| `git diff --check` | ✅ No whitespace errors |
| Removed-style marker scan | ✅ No adaptive dark mode, serif display, gradient, brand shell, audit chip, or decorative sequence marker |
| Tablet visual QA | ✅ Captures 1–7 follow the approved white/gray/blue/yellow/green language; auto-advance, review, anomaly, and success flows pass |
| Mobile visual QA | ✅ At 390×844, `scrollWidth === innerWidth === 390`; both context values render fully (`scrollWidth === width === 243.28125`) |
| Dialog / console QA | ✅ Anomaly dialog fits the viewport; fresh-tab console errors: `[]` |

### Phase 5 Files

| File | Action | Purpose |
|---|---|---|
| `frontend/src/data/stockCatalog.ts` | Modified | Validate all stock-row provenance before excluded-identity handling |
| `frontend/src/data/stockCatalog.test.ts` | Modified | Regress corrupt provenance on an excluded identity |
| `frontend/src/countFlow.ts` | Modified | Reject whitespace-only warehouse/source/product selections |
| `frontend/src/countFlow.test.ts` | Modified | Prove invalid selections do not navigate |
| `frontend/src/App.tsx` | Rebuilt | Match captures 1–7 with real data and explicit actions |
| `frontend/src/App.test.tsx` | Extended | Cover missing stock, responsive context, and capture landmarks/actions |
| `frontend/src/styles.css` | Rebuilt | Match approved tablet and mobile visual system |
| `openspec/changes/automatic-selection-navigation/tasks.md` | Modified | Track 5/5 Phase 5 remediation completion |

### Phase 5 Browser Evidence

- Tablet landscape inspection covered captures 1–7 and confirmed the approved tablet border, compact context header, bounded real-data lists, selected-product keypad, compact review, yellow anomaly, and green-only success composition.
- A first direct comparison found two residual deviations: a separate invented context-action row and an extra quantity-screen product action. A strict RED test captured both before the controls were moved into the visually unchanged header cells and the extra quantity action was removed.
- Final tablet screenshots confirmed captures 2 and 4 no longer contain the invented actions while explicit reset/source switching remain accessible through the header.
- Mobile catalog inspection at 390×844 reported no horizontal overflow and full context values: `innerWidth=390`, `scrollWidth=390`, and both values `scrollWidth === width === 243.28125`.
- The anomaly dialog remained within the mobile viewport, and a fresh navigation tab reported zero console errors. Historical HMR reload errors occurred only in a long-lived development tab while source files were changing.

## Phase 6: Mobile Catalog Density

### Task Status

- [x] 6.1 Added strict-TDD acceptance coverage for removing the warehouse helper and retaining complete, selectable product-row semantics.
- [x] 6.2 Removed only the warehouse helper and compacted mobile Reference/Unit/SD metadata into a horizontal grid without changing the tablet grid.
- [x] 6.3 Automated verification and browser QA passed at 390×844, 412×915, and 1180×820 through the browser-enabled root executor.

### Phase 6 TDD Evidence

| Task | Test File / Command | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|---|---|---|---|---|---|---|---|
| 6.1 | `npx vitest run src/App.test.tsx` | React integration / accessibility | ✅ Existing App suite 10/10 | ✅ 2 failures: redundant helper present and compact metadata group absent | ✅ Focused App suite 12/12 | ✅ Available and unavailable SD values preserve distinct product-row behavior | ✅ Assertions verify visible labels/values and accessible selection rather than CSS classes |
| 6.2 | `src/App.tsx`, `src/styles.css` | Responsive UI | ✅ Existing tablet composition and selection behavior covered | ✅ New acceptance tests failed before production changes | ✅ Helper removed; metadata grouped; focused App suite 12/12 | ✅ Full and unavailable SD variants wrap without truncation | ✅ Desktop `display: contents` preserves the existing tablet grid; mobile uses a bounded three-column metadata grid and the existing `.counted` state avoids `:has()` |
| 6.3 | Data check, tests, lint, TypeScript, build, browser QA | Verification | ✅ Phase 5 verification baseline green | N/A — verification task | ✅ Automated commands and browser QA green | ✅ 390×844, 412×915, and 1180×820 prove phone density and tablet parity | ✅ Final selector uses the existing `.counted` state instead of `:has()` |

### Phase 6 Automated Verification

| Command | Result |
|---|---|
| `npm run data:check` | ✅ Checked 1,413 rows, 1,048 identities, and 260 missing article numbers |
| `npm test -- --run` | ✅ 4/4 Node tests + 25/25 Vitest tests (29 total) |
| `npm run lint` | ✅ ESLint passed with no findings |
| `npx tsc -b` | ✅ TypeScript passed |
| `npm run build` | ✅ Production build passed; 34 modules transformed |
| `git diff --check` | ✅ No whitespace errors |
| Helper preservation scan | ✅ Warehouse helper absent; source auto-advance helper remains exactly once |
| Browser QA | ✅ 390×844, 412×915, and 1180×820 passed with zero page/card/field overflow and zero fresh-tab console errors |

### Phase 6 Files

| File | Action | Purpose |
|---|---|---|
| `frontend/src/App.test.tsx` | Extended | Cover helper removal, accessible selection, complete metadata, arrow affordance, and unavailable SD |
| `frontend/src/App.tsx` | Modified | Remove only the warehouse helper and group product metadata |
| `frontend/src/styles.css` | Modified | Compact mobile rows while preserving the tablet grid and ≥44px touch target |
| `openspec/changes/automatic-selection-navigation/tasks.md` | Modified | Track Phase 6 RED/GREEN completion |
| `openspec/changes/automatic-selection-navigation/state.yaml` | Modified | Record all 23 tasks complete |

### Phase 6 Browser Evidence

- At **390×844**, `documentElement.scrollWidth === clientWidth === 390`; the selected warehouse, inventory base, and count remain fully visible. The first three product buttons measure **76px** high and **358px** wide, have no internal overflow, and render Reference/Unit/SD in distinct horizontal columns (~120/71/89px). **Five complete cards** fit in the viewport versus roughly three in the supplied pre-change capture.
- At **412×915**, `documentElement.scrollWidth === clientWidth === 412`; context and product fields remain complete with no overflow. The first three cards remain **76px** high and **six complete cards** fit in the viewport.
- At **1180×820** tablet landscape, `documentElement.scrollWidth === clientWidth === 1180`; the approved one-line product-row composition remains at **66px** high with name, Reference, Unit, SD, and arrow aligned and unobscured.
- Visual inspection confirmed full values, preserved arrows, safe wrapping for long product names, and the approved white/gray/blue tablet language.
- Fresh-tab console errors: `[]`.

## Phase 7: Base Provenance Verification Remediation

### Task Status

- [x] 7.1 Added strict-TDD regression coverage for empty and whitespace-only inventory-base source-sheet provenance.
- [x] 7.2 Added a fail-closed catalog invariant before product normalization so malformed base provenance cannot reach displayed products.
- [x] 7.3 Passed deterministic data, complete automated, lint, TypeScript, production-build, whitespace, and independent adversarial-probe verification.

### Phase 7 TDD Evidence

| Task | Test File / Command | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|---|---|---|---|---|---|---|---|
| 7.1 | `src/data/stockCatalog.test.ts` | Unit / reconciliation | ✅ Existing catalog suite 6/6 | ✅ Empty and whitespace cases both failed because initialization returned a catalog | ✅ Focused catalog suite 8/8 | ✅ `""` and `"   "` exercise distinct malformed inputs | ✅ Assertions require `StockCatalogError` and the exact invariant message |
| 7.2 | `src/data/stockCatalog.ts` | Unit / fail-closed boundary | ✅ Valid workbook reconciliation remained covered | ✅ Blank base provenance propagated to product provenance before the fix | ✅ Nonempty trimmed `sourceSheet` is required before relationship mapping and product normalization | ✅ Valid workbook source plus two invalid forms pass | ➖ Minimal invariant is already isolated through `assertCatalog` |
| 7.3 | Data check, full tests, lint, TypeScript, build, diff check, standalone probe | Verification | ✅ Phase 6 full suite 29/29 | N/A — verification task | ✅ All commands and probe passed | ✅ Standalone probe rejected both empty and whitespace values | ✅ Generated TypeScript build info restored after verification |

### Phase 7 Automated Verification

| Command | Result |
|---|---|
| `npm run data:check` | ✅ Checked 1,413 rows, 1,048 identities, and 260 missing article numbers |
| `npm test -- --run` | ✅ 4/4 Node tests + 27/27 Vitest tests (31 total) |
| `npm run lint` | ✅ ESLint passed with no findings |
| `npx tsc -b` | ✅ TypeScript passed |
| `npm run build` | ✅ Production build passed; 34 modules transformed |
| `git diff --check` | ✅ No whitespace errors |
| Standalone `vite-node` adversarial probe | ✅ Empty and whitespace `sourceSheet` values both raised the expected `StockCatalogError` before product normalization |

### Phase 7 Files

| File | Action | Purpose |
|---|---|---|
| `frontend/src/data/stockCatalog.test.ts` | Modified | Regress empty and whitespace inventory-base provenance |
| `frontend/src/data/stockCatalog.ts` | Modified | Fail closed on invalid inventory-base source-sheet provenance |
| `openspec/changes/automatic-selection-navigation/tasks.md` | Modified | Mark Phase 7 complete |
| `openspec/changes/automatic-selection-navigation/state.yaml` | Modified | Record all 26 tasks complete |
| `openspec/changes/automatic-selection-navigation/apply-progress.md` | Modified | Preserve cumulative evidence and add Phase 7 TDD/verification results |

### Phase 7 Scope

- No Phase 6 UI source or styles were changed.
- Warning-only verification findings were intentionally left unchanged.
- The failing verification report remains historical evidence; the next `sdd-verify` run should refresh its verdict against this remediation.

## Phase 8: Mobile Scroll-Surface Remediation

### Task Status

- [x] 8.1 Added strict-TDD acceptance coverage for source-helper removal, one accessible scroll owner, and final source/product reachability at 390×844 and 412×915.
- [x] 8.2 Removed only the source helper and made `.screen` the sole mobile vertical scroller while preserving safe-area protection, 76px product rows, context, and tablet rules.
- [x] 8.3 Automated verification and root browser QA passed at 390×844, 412×915, and 1180×820.

### Phase 8 TDD Evidence

| Task | Test File / Command | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|---|---|---|---|---|---|---|---|
| 8.1 | `src/App.test.tsx` | React integration / accessibility | ✅ Existing App suite 12/12 | ✅ Both mobile cases failed because the helper remained and no named scroll region existed | ✅ Focused App suite 14/14 | ✅ 390×844 and 412×915 cover source and catalog final-item contracts | ✅ Assertions use visible content and an accessible named region rather than CSS class matching |
| 8.2 | `src/App.tsx`, `src/styles.css` | Responsive UI | ✅ Phase 6 helper/density/tablet tests remained green | ✅ Nested mobile list ownership and helper obstruction were captured before production changes | ✅ Source/catalog expose one focusable content region; nested list caps/overflow are disabled only below 760px | ✅ Source and 290-row catalog paths both use the same scroll owner | ✅ Shared mobile override combines `.option-grid` and `.product-list`; tablet base rules remain untouched |
| 8.3 | Data check, full tests, lint, TypeScript, build, diff check, root browser QA | Verification | ✅ Phase 7 full suite 31/31 | N/A — verification task | ✅ All automated commands and viewport checks passed | ✅ Two phone sizes plus tablet landscape prove breakpoint behavior | ✅ Generated TypeScript build info restored; no unrelated warning scope changed |

### Phase 8 Automated Verification

| Command | Result |
|---|---|
| `npm run data:check` | ✅ Checked 1,413 rows, 1,048 identities, and 260 missing article numbers |
| `npm test -- --run` | ✅ 4/4 Node tests + 29/29 Vitest tests (33 total) |
| `npm run lint` | ✅ ESLint passed with no findings |
| `npx tsc -b` | ✅ TypeScript passed |
| `npm run build` | ✅ Production build passed; 34 modules transformed |
| `git diff --check` | ✅ No whitespace errors |
| Source-helper scan | ✅ Exact helper count is 0 |
| Root browser QA | ✅ Mobile outer overflow/dead zone 0, one `.screen` scroller, final content safe-area reachable, tablet unchanged, console errors `[]` |

### Phase 8 Browser Evidence

- **390×844 source:** document/body exactly 390×844 with no outer overflow; `.screen` is the only actual vertical scroller (740px client / 953px scroll); `.source-grid` is visible and non-scrollable (745px client/scroll). Final source bottom **828px** is above the safe-area limit **831px**.
- **390×844 catalog:** document/body has no outer overflow; `.screen` is the only scroller (740px client / 24,231px scroll); `.product-list` is visible and non-scrollable. The first row remains **76px** and the final product bottom **820px** equals the viewport minus the **24px** safe area.
- **412×915 source/catalog:** no outer overflow; exactly one `.screen` scroller; nested lists remain non-scrollable. Final source bottom **899px ≤ 902px** safe limit and final product bottom **891px = 915px - 24px**.
- **1180×820 tablet:** no document overflow; the existing `.source-grid` and `.product-list` inner scrollers remain active, product rows remain **66px**, context is complete, and the approved white/gray/blue composition is unchanged.
- Fresh target-tab console errors: `[]`.

### Phase 8 Files

| File | Action | Purpose |
|---|---|---|
| `frontend/src/App.test.tsx` | Modified | Cover helper absence, accessible single-scroll ownership, and final content |
| `frontend/src/App.tsx` | Modified | Remove the source helper and expose the source/catalog scroll region |
| `frontend/src/styles.css` | Modified | Disable nested list scrolling only on mobile and preserve safe-area scroll padding |
| `openspec/changes/automatic-selection-navigation/tasks.md` | Modified | Mark Phase 8 complete |
| `openspec/changes/automatic-selection-navigation/state.yaml` | Modified | Record all 29 tasks complete |
| `openspec/changes/automatic-selection-navigation/apply-progress.md` | Modified | Preserve cumulative evidence and add Phase 8 TDD/browser results |

### Phase 8 Scope

- Phase 7 catalog validation and all Phase 6 product-density behavior remain unchanged.
- Warning-only verification findings were not modified.
- No commit or push was performed.

## Phase 9: Full-Viewport Application Shell

> **Historical evidence superseded by task 9.4:** the exact fixed-height,
> hidden-document-overflow, named nested-scroll-region, old metadata-name/list-role,
> and directly editable quantity-input claims below are not current GREEN
> contracts. Task 9.4 records the approved replacement behavior and current
> executable evidence.

### Task Status

- [x] 9.1 Added strict-TDD responsive acceptance coverage for an undecorated full-viewport shell at 390×844, 768×1024, 1024×768, 1180×820, and 1366×768.
- [x] 9.2 Removed the centered fixed-size device frame and made the root, application shell, and application surface fill the dynamic viewport while preserving internal scroll ownership and hierarchy.
- [x] 9.3 Automated verification and root browser QA passed at all five required viewport sizes.

### Phase 9 TDD Evidence

| Task | Test File / Command | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|---|---|---|---|---|---|---|---|
| 9.1 | `src/App.test.tsx` | React integration / responsive contract | ✅ Existing App suite 14/14 | ✅ Five viewport cases failed because the shell had no full-width declaration and retained padding, size caps, border, radius, and shadow | ✅ Focused App suite 19/19 | ✅ Phone, portrait tablet, landscape tablet, large tablet, and desktop cases use the same semantic shell contract | ✅ Assertions select the semantic `main` and its rendered surface; zero values normalize JSDOM's `0`/`0px` forms |
| 9.2 | `src/styles.css` | Responsive UI | ✅ Phase 8 mobile/tablet flow and scroll tests remained green | ✅ Existing base styles centered an 1180×760 surface with 24px outer padding, 620px minimum height, and decorative framing | ⚠️ Superseded by 9.4: current shell and surface use full width with `min-height: 100dvh` and browser-owned document scrolling | ⚠️ Historical browser geometry only; not current verification | ✅ Decorative framing remains removed |
| 9.3 | Data check, full tests, lint, TypeScript, build, diff check, root browser QA | Verification | ✅ Phase 8 full suite 33/33 | N/A — verification task | ⚠️ Historical pass invalidated as current evidence when approved behavior changed; see 9.4 | ⚠️ Historical viewport evidence only | ✅ Historical build evidence retained for audit chronology |

### Phase 9 Automated Verification

| Command | Result |
|---|---|
| `npm run data:check` | ✅ Checked 1,413 rows, 1,048 identities, and 260 missing article numbers |
| `npm test -- --run` | ✅ 4/4 Node tests + 34/34 Vitest tests (38 total) |
| `npm run lint` | ✅ ESLint passed with no findings |
| `npx tsc -b` | ✅ TypeScript passed |
| `npm run build` | ✅ Production build passed; 34 modules transformed |
| `git diff --check` | ✅ No whitespace errors |
| Root browser QA | ✅ Five shell sizes, responsive scrolling, flow spot check, and fresh console inspection passed |

### Phase 9 Browser Evidence

- **390×844, 768×1024, 1024×768, 1180×820, and 1366×768:** `html`, `body`, `#root`, `.app-shell`, and `.tablet-frame` all start at `(0,0)` and exactly match the viewport width and height. Document overflow deltas are `0/0`.
- At every target size, shell padding is **0px**; surface border widths and radius are **0px**; shadow is **none**; `min-height` is **0px**; `max-width` and `max-height` are **none**.
- **390×844 catalog:** `.screen` remains the sole vertical scroller with a 740px client height; `.product-list` is visible and non-scrollable, rows remain **76px**, and the final row stops **24px** above the screen bottom.
- **1024×768 source/catalog:** context remains approximately **74px**, screen height **694px**, source/product inner list scrolling remains active, and product rows remain **66px**.
- A complete 1024×768 warehouse → source → product → quantity → review spot check passed with workbook-derived context and stock intact.
- Fresh-tab console errors: `[]`.

### Phase 9 Files

| File | Action | Purpose |
|---|---|---|
| `frontend/src/App.test.tsx` | Modified | Add five responsive full-viewport shell acceptance cases |
| `frontend/src/styles.css` | Modified | Remove fixed/decorative device framing and fill every viewport |
| `openspec/changes/automatic-selection-navigation/tasks.md` | Modified | Mark Phase 9 complete |
| `openspec/changes/automatic-selection-navigation/state.yaml` | Modified | Record all 32 tasks complete |
| `openspec/changes/automatic-selection-navigation/apply-progress.md` | Modified | Preserve Phase 9 TDD, automated, and browser evidence |

### Phase 9 Scope

- Internal app hierarchy, workbook-derived data, reducer behavior, context height calculations, mobile safe area, phone single-scroll ownership, tablet inner scrolling, and 76px/66px row heights remain intact.
- Warning-only accessibility findings from prior verification were intentionally left unchanged.
- No commit or push was performed.

## Phase 9.4: Pre-Phase-10 Baseline Realignment

### Task Status

- [x] 9.4 Replaced all 14 stale `App.test.tsx` contracts with the approved current behaviors, added the missing compound-control focus treatment under strict RED → GREEN, and restored both requested test commands to GREEN.
- [ ] 10.1–10.3 remain pending; no session-summary production behavior was implemented.
- `verify-report.md` remains stale/pending and must be replaced only after Phase 10 implementation and fresh verification.

### TDD Cycle Evidence

| Task | Test File / Command | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|---|---|---|---|---|---|---|---|
| 9.4 | `src/App.test.tsx`, `src/styles.css` | React integration / accessibility / responsive contract | ⚠️ Confirmed baseline incident: 5/19 App tests passed and 14/19 failed only on stale approved-behavior contracts | ✅ After contract realignment, the focused suite reached 19/20; the new quantity focus-treatment assertion failed because `.quantity-box:focus-within` was absent | ✅ Minimal two-declaration focus rule produced 20/20 focused App tests; full suite passed 35/35 Vitest tests plus 4/4 Node tests | ✅ Five viewport sizes, two mobile content-reachability sizes, available/unavailable stock, normal/anomalous save, correction, context reset/source switch, and focus behavior remain covered | ✅ Shared `enterQuantityWithKeypad` helper asserts the display is read-only and drives state only through accessible keypad buttons; no production-flow redesign |

### Baseline Verification

| Stage | Command | Result |
|---|---|---|
| Before remediation | `npm test -- --run src/App.test.tsx` | ❌ 4/4 Node tests passed; App suite 5 passed / 14 failed |
| Focus-treatment RED | `npm test -- --run src/App.test.tsx` | ❌ 4/4 Node tests passed; App suite 19 passed / 1 failed because `.quantity-box:focus-within` was absent |
| Focused GREEN | `npm test -- --run src/App.test.tsx` | ✅ 4/4 Node tests passed; App suite 20/20 passed |
| Full GREEN | `npm test -- --run` | ✅ 4/4 Node tests passed; Vitest suite 35/35 passed (39 total) |

### Approved Current Contracts

- `.app-shell` and `.tablet-frame` are full width with `min-height: 100dvh`; they are not fixed to exact viewport height.
- The browser document owns vertical scrolling; the capture flow does not expose a named nested “Contenido desplazable” region.
- Product collections and compact dynamic metadata use valid accessible `group` semantics and their current complete names.
- “Cantidad contada” is a read-only display. Accessible custom-keypad buttons are the only quantity-entry path, and tests assert each state update.
- `.quantity-box:focus-within` supplies a visible 3px blue outline with a 3px offset while the inner display keeps `outline: 0`.

### Files

| File | Action | Purpose |
|---|---|---|
| `frontend/src/App.test.tsx` | Modified | Realign stale responsive, scrolling, metadata, group-role, and keypad interaction contracts; add focused quantity treatment coverage |
| `frontend/src/styles.css` | Modified | Add the smallest visible compound-control focus treatment |
| `openspec/changes/automatic-selection-navigation/design.md` | Modified | Document min-height growth and browser-owned document scrolling |
| `openspec/changes/automatic-selection-navigation/tasks.md` | Modified | Add and complete pre-Phase-10 task 9.4 |
| `openspec/changes/automatic-selection-navigation/state.yaml` | Modified | Record 9.4 complete and Phase 10 pending |
| `openspec/changes/automatic-selection-navigation/apply-progress.md` | Modified | Supersede stale GREEN claims and record current RED/GREEN/full-suite evidence |

### Remaining Risks

- The current responsive test is a declarative jsdom CSS-contract test; fresh physical browser geometry was not requested or rerun in this remediation.
- The prior dependency-audit findings remain out of scope.
- Phase 10 behavior and its verification are still entirely pending.
- No commit or push was performed.

## Phase 10: Session Count Summary

### Task Status

- [x] 10.1 Added strict-TDD selector and React integration coverage for metrics, repeated events, mixed units, available/unavailable differences, accessible zero-count navigation, populated/empty views, and quantity/review draft preservation.
- [x] 10.2 Added pure summary derivation, presentation-only summary navigation, a focused summary component, and responsive semantic summary styles without changing `countFlowReducer` or confirmed records.
- [ ] 10.3 remains pending for independent verification and browser QA; `verify-report.md` was not updated.

### TDD Cycle Evidence

| Task | Test File / Command | Layer | Safety Net | RED | GREEN | TRIANGULATE | REFACTOR |
|---|---|---|---|---|---|---|---|
| 10.1 | `src/countSummary.test.ts`, `src/App.test.tsx` | Unit + React integration | ✅ Repaired baseline: App 20/20, Vitest 35/35, Node 4/4 | ✅ Selector module missing and 3 new App behaviors failed; existing 20 App cases remained green | ✅ Focused summary/App suite 26/26 plus Node 4/4 | ✅ Empty/populated sessions, repeated products, two contexts, available/unavailable stock, mixed units, quantity and review round trips | ✅ User-visible semantic assertions; whitespace-tolerant warehouse match |
| 10.2 | `src/countSummary.ts`, `src/CountSummaryView.tsx`, `src/App.tsx`, `src/styles.css` | Pure selector + presentation UI | ✅ Reducer and existing App behavior remained covered | ✅ Tests required absent selector, interactive header control, summary surface, and non-destructive return | ✅ Full Vitest suite 41/41 plus Node 4/4 | ✅ Four metrics, event order/detail, zero state, normal saved record, and two active-draft steps | ✅ Summary rendering extracted from `App.tsx`; visibility remains App-local presentation state |

### Commands

| Stage | Command | Result |
|---|---|---|
| RED | `npm test -- --run src/countSummary.test.ts src/App.test.tsx` | ❌ `countSummary` module missing; 3 new App tests failed; existing App tests 20/20 remained green |
| Focused GREEN | `npm test -- --run src/countSummary.test.ts src/App.test.tsx` | ✅ 26/26 Vitest tests plus 4/4 Node tests |
| Full unit GREEN | `npm test -- --run` | ✅ 41/41 Vitest tests plus 4/4 Node tests |

### Files

| File | Action | Purpose |
|---|---|---|
| `frontend/src/countSummary.ts` | Created | Derive read-only session metrics and ordered event rows |
| `frontend/src/countSummary.test.ts` | Created | Cover metrics, repeats, mixed units, contexts, differences, and empty input |
| `frontend/src/CountSummaryView.tsx` | Created | Render semantic metrics, empty state, event detail, anomaly status, and return action |
| `frontend/src/App.tsx` | Modified | Add presentation-only summary navigation and accessible header control |
| `frontend/src/App.test.tsx` | Modified | Cover empty/populated navigation and exact draft/review preservation |
| `frontend/src/styles.css` | Modified | Add responsive summary button, metrics, empty state, and event layout |
| `openspec/changes/automatic-selection-navigation/tasks.md` | Modified | Mark 10.1 and 10.2 complete while leaving 10.3 pending |
| `openspec/changes/automatic-selection-navigation/apply-progress.md` | Modified | Record Phase 10 RED/GREEN evidence and remaining verification |

### Scope and Risks

- No reducer actions, record mutation, quantity aggregation, edit/delete/export/persistence, attribution, or ERP synchronization were added.
- No browser QA, lint, TypeScript build, or production build was run; those remain explicitly assigned to task 10.3.
- No commit or push was performed.

### Phase 10 Floating-Point Presentation Remediation

- **Bug:** counted `851` versus expected stock `851.4316` rendered the binary floating-point artifact `-0,4316000000000031 Liter`.
- **RED:** `npm test -- --run src/countSummary.test.ts src/App.test.tsx` failed 2 new cases while 26 existing focused cases passed.
- **Fix:** summary derivation now rounds numeric differences to the catalog's four-decimal precision before presentation.
- **GREEN:** focused suite passed 28/28 Vitest plus 4/4 Node; full suite passed 43/43 Vitest plus 4/4 Node.
- **Files:** `frontend/src/countSummary.ts`, `frontend/src/countSummary.test.ts`, and `frontend/src/App.test.tsx`.
- Task 10.3 remains pending; no commit or push was performed.


## Phase 10.3 Final Verification — 2026-07-26

- Automated evidence passed after browser remediation: data check; focused 28/28 Vitest plus 4/4 Node tests; full 43/43 Vitest plus 4/4 Node tests; lint; TypeScript; production build; diff check.
- Phone 390×844 passed zero-count and populated summary flows, draft `851` round trip, read-only quantity display, metrics `1/1/1/0`, complete ACEITE event details, browser-owned document scrolling, no horizontal overflow, and zero console warnings/errors.
- Tablet 1024×768 passed full metrics/event rendering, normalized `-0,4316 Liter` difference, no horizontal overflow, and zero console warnings/errors.
- Unit/UI coverage confirms repeated events, cross-source whole-session scope, anomaly counts, selector behavior, and mixed-unit non-aggregation.
- Task 10.3 is complete and the change is ready for archive.
