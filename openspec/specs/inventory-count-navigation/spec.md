# inventory-count-navigation

## ADDED Requirements

### Requirement: Single safe auto-navigation
Each valid warehouse, source, or product selection MUST advance to the next step exactly once. Re-renders, duplicate events, invalid values, and empty results MUST NOT trigger additional navigation.

#### Scenario: Safe selection
- GIVEN the current step has a valid unselected value
- WHEN the user selects it once
- THEN navigation advances one step exactly once

#### Scenario: Duplicate processing
- GIVEN a selection already caused navigation
- WHEN its state is re-rendered or the event repeats
- THEN no second navigation occurs

### Requirement: Consequential actions remain explicit
Quantity review/correction, saving, context switching, and anomaly-exception confirmation MUST require an explicit user action and MUST NOT auto-advance or auto-confirm.

#### Scenario: Anomaly requires confirmation
- GIVEN entered quantity differs from selected-source `SD`/`referenceStock`
- WHEN the anomaly is displayed
- THEN saving remains blocked until the user explicitly confirms the exception
