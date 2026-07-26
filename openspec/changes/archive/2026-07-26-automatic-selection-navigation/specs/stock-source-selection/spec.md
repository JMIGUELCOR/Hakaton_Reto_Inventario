# stock-source-selection

## ADDED Requirements

### Requirement: Workbook-derived source catalog
The system MUST load physical warehouses, inventory bases, products, and source stocks only from `contexto/stock-erp.json` or a deterministic typed fixture generated from it; handcrafted demo arrays and browser-side XLSX parsing MUST NOT be used. It MUST reconcile 48 physical warehouses, 8 inventory bases, and 1,048 unique references, preserve workbook sheet/row provenance, and reject or expose any reconciliation failure.

#### Scenario: Valid derived dataset
- GIVEN a dataset matching all verified invariants
- WHEN the catalog is initialized
- THEN all entities are available with workbook sheet/row provenance

#### Scenario: Reconciliation failure
- GIVEN any invariant or provenance field is missing or inconsistent
- WHEN the catalog is initialized
- THEN the dataset is not presented as reconciled

### Requirement: Independent source selection
The system MUST treat physical warehouse and inventory base as independent, with relationship `independent-unconfirmed`, and MUST NOT infer or display a mapping. Selecting a base MUST expose only its own `referenceStocks`.

#### Scenario: Select a source
- GIVEN a warehouse is selected and eight bases are available
- WHEN the user selects one base
- THEN only that base’s source-specific references are selectable

#### Scenario: Empty source result
- GIVEN the selected base has no matching selectable references
- WHEN its product step opens
- THEN an empty state is shown and no product is auto-selected
