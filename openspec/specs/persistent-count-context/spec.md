# persistent-count-context

## ADDED Requirements

### Requirement: Persistent progressive context
The system MUST continuously show the selected warehouse, selected source or “Not selected,” and confirmed-count total without losing context across responsive layouts.

#### Scenario: Progressive context
- GIVEN only a warehouse is selected
- WHEN the context bar renders
- THEN it shows the warehouse, “Not selected,” and the current confirmed total

#### Scenario: Explicit save updates progress
- GIVEN a reviewed count has not been saved
- WHEN the user explicitly saves it
- THEN the confirmed total increments exactly once

#### Scenario: Responsive preservation
- GIVEN the viewport changes between mobile and desktop sizes
- WHEN the layout reflows
- THEN warehouse, source, and confirmed total remain visible and unchanged

### Requirement: Reset and context switching
Changing or resetting context MUST be explicit, clear dependent selections, and MUST NOT silently alter confirmed counts.

#### Scenario: Switch source
- GIVEN a product is selected
- WHEN the user explicitly chooses another source
- THEN product selection resets and products are filtered to the new source

#### Scenario: Reset context
- GIVEN selections and confirmed counts exist
- WHEN the user confirms a context reset
- THEN selections clear while confirmed counts remain unchanged unless separately reset explicitly

### Requirement: Non-destructive session-summary navigation
The confirmed-count context control MUST be an explicit accessible button showing the total, “Ver resumen,” and a directional indicator. It MUST open a full in-app summary view rather than a modal or count-flow reducer step, and returning MUST preserve the exact capture step and draft.

#### Scenario: Open and return during a draft
- GIVEN a quantity draft exists at any active capture step
- WHEN the user opens the summary and activates its return action
- THEN the same step, draft, selections, and confirmed records remain unchanged

#### Scenario: Empty session
- GIVEN no records are confirmed
- WHEN the user opens the summary
- THEN an empty state and return action are shown

### Requirement: Session-wide summary metrics
The summary MUST cover all in-memory confirmed records across warehouses and inventory bases. It MUST report confirmed-record count, unique product-reference count, records differing from available reference stock, and confirmed-anomaly count. It MUST NOT aggregate quantities across incompatible units.

#### Scenario: Metrics span contexts and repeated products
- GIVEN confirmed events include multiple contexts and repeated product references
- WHEN summary metrics are calculated
- THEN every event contributes to record metrics while each product reference contributes once to the unique-reference metric

#### Scenario: Difference requires available stock
- GIVEN confirmed events include equal, different, and unavailable reference stock
- WHEN the difference metric is calculated
- THEN only records with available stock and unequal counted quantity are included

### Requirement: Confirmed-event detail
The summary MUST show every confirmed event, including repeats, with product name/reference, counted quantity/unit, expected stock and difference when available, warehouse, inventory base, and anomaly indicator. Unavailable expected stock MUST remain explicit.

#### Scenario: Render all event rows
- GIVEN repeated products were confirmed in one or more contexts
- WHEN the summary renders
- THEN one row is shown per confirmation in session order with its own values and anomaly state

#### Scenario: Preserve unit meaning
- GIVEN confirmed events use incompatible units
- WHEN quantities are presented
- THEN each event retains its own unit and no cross-unit quantity total is displayed
