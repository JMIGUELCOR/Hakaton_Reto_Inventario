# product-identification

## ADDED Requirements

### Requirement: Separate identity from expected stock
Product identity MUST derive only from `Nr.Artículo`, `Artículo`, and `Unidad`; anomaly comparison MUST derive only from the selected source’s `SD`/`referenceStock`. Displayed products MUST retain reference and stock provenance.

#### Scenario: Identified reference
- GIVEN a selected-base reference has identity and stock data
- WHEN the product is shown
- THEN identity fields and expected stock match their distinct workbook-derived sources

#### Scenario: Unidentified reference
- GIVEN a reference lacks any required identity field
- WHEN it would enter selection
- THEN it is marked unidentified or excluded, never assigned invented identity

#### Scenario: Missing expected stock
- GIVEN identity exists but selected-source stock is empty
- WHEN quantity is reviewed
- THEN expected stock is unavailable and no fabricated anomaly baseline is used

## Verification Contract
Strict TDD MUST be followed: each behavior and reconciliation rule SHALL have a failing Vitest/React Testing Library test before implementation, without backend or network dependencies.
