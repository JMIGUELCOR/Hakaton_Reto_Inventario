import { describe, expect, it } from "vitest";

import {
  countFlowReducer,
  createInitialCountFlowState,
  selectIsAnomaly,
} from "./countFlow";

function selectContext() {
  let state = createInitialCountFlowState();
  state = countFlowReducer(state, {
    type: "SELECT_WAREHOUSE",
    warehouseId: "warehouse-1",
  });
  state = countFlowReducer(state, {
    type: "SELECT_SOURCE",
    inventoryBaseId: "inventory-base-1",
  });
  return state;
}

function createReviewedDraft(quantity = "10", referenceStock: number | null = 10) {
  let state = selectContext();
  state = countFlowReducer(state, {
    type: "SELECT_PRODUCT",
    productId: "article-1",
    unit: "Unidad",
    referenceStock,
  });
  state = countFlowReducer(state, { type: "SET_QUANTITY", quantity });
  return countFlowReducer(state, { type: "REVIEW_QUANTITY" });
}

describe("count flow reducer", () => {
  it("auto-advances each safe selection exactly once and ignores duplicate events", () => {
    const initial = createInitialCountFlowState();
    const warehouseSelected = countFlowReducer(initial, {
      type: "SELECT_WAREHOUSE",
      warehouseId: "warehouse-1",
    });
    const duplicateWarehouse = countFlowReducer(warehouseSelected, {
      type: "SELECT_WAREHOUSE",
      warehouseId: "warehouse-1",
    });
    const sourceSelected = countFlowReducer(warehouseSelected, {
      type: "SELECT_SOURCE",
      inventoryBaseId: "inventory-base-1",
    });
    const productSelected = countFlowReducer(sourceSelected, {
      type: "SELECT_PRODUCT",
      productId: "article-1",
      unit: "Unidad",
      referenceStock: 10,
    });

    expect(warehouseSelected.step).toBe("source");
    expect(duplicateWarehouse).toBe(warehouseSelected);
    expect(sourceSelected.step).toBe("catalog");
    expect(productSelected.step).toBe("quantity");
    expect(
      countFlowReducer(productSelected, {
        type: "SELECT_PRODUCT",
        productId: "article-2",
        unit: "Unidad",
        referenceStock: 20,
      }),
    ).toBe(productSelected);
  });

  it("does not advance for blank warehouse, source, or product selections", () => {
    const initial = createInitialCountFlowState();
    const invalidWarehouse = countFlowReducer(initial, {
      type: "SELECT_WAREHOUSE",
      warehouseId: "   ",
    });
    const warehouseSelected = countFlowReducer(initial, {
      type: "SELECT_WAREHOUSE",
      warehouseId: "warehouse-1",
    });
    const invalidSource = countFlowReducer(warehouseSelected, {
      type: "SELECT_SOURCE",
      inventoryBaseId: "   ",
    });
    const sourceSelected = countFlowReducer(warehouseSelected, {
      type: "SELECT_SOURCE",
      inventoryBaseId: "inventory-base-1",
    });
    const invalidProduct = countFlowReducer(sourceSelected, {
      type: "SELECT_PRODUCT",
      productId: "   ",
      unit: "   ",
      referenceStock: 10,
    });

    expect(invalidWarehouse).toBe(initial);
    expect(invalidSource).toBe(warehouseSelected);
    expect(invalidProduct).toBe(sourceSelected);
  });

  it("keeps review, correction, and source switching explicit", () => {
    const selected = countFlowReducer(selectContext(), {
      type: "SELECT_PRODUCT",
      productId: "article-1",
      unit: "Unidad",
      referenceStock: 10,
    });
    const withQuantity = countFlowReducer(selected, {
      type: "SET_QUANTITY",
      quantity: "12",
    });
    const reviewed = countFlowReducer(withQuantity, { type: "REVIEW_QUANTITY" });
    const corrected = countFlowReducer(reviewed, { type: "CORRECT_QUANTITY" });
    const switched = countFlowReducer(corrected, { type: "START_SOURCE_SWITCH" });

    expect(withQuantity.step).toBe("quantity");
    expect(reviewed.step).toBe("review");
    expect(corrected.step).toBe("quantity");
    expect(corrected.quantity).toBe("12");
    expect(switched.step).toBe("source");
    expect(switched.inventoryBaseId).toBeNull();
    expect(switched.productId).toBeNull();
    expect(switched.quantity).toBe("");
  });

  it("saves a reviewed draft once and retains confirmed counts across context reset", () => {
    const reviewed = createReviewedDraft();
    const saved = countFlowReducer(reviewed, { type: "REQUEST_SAVE" });
    const duplicateSave = countFlowReducer(saved, { type: "REQUEST_SAVE" });
    const reset = countFlowReducer(saved, { type: "RESET_CONTEXT" });

    expect(saved.step).toBe("success");
    expect(saved.confirmed).toHaveLength(1);
    expect(saved.confirmed[0]).toMatchObject({
      warehouseId: "warehouse-1",
      inventoryBaseId: "inventory-base-1",
      productId: "article-1",
      quantity: 10,
      unit: "Unidad",
      referenceStock: 10,
    });
    expect(duplicateSave).toBe(saved);
    expect(reset.step).toBe("warehouse");
    expect(reset.confirmed).toHaveLength(1);
    expect(reset.warehouseId).toBeNull();
    expect(reset.inventoryBaseId).toBeNull();
  });

  it("clears confirmed counts only through the separate explicit session reset", () => {
    const saved = countFlowReducer(createReviewedDraft(), { type: "REQUEST_SAVE" });
    const reset = countFlowReducer(saved, { type: "RESET_SESSION" });

    expect(saved.confirmed).toHaveLength(1);
    expect(reset).toEqual(createInitialCountFlowState());
  });

  it("blocks anomalous saves until the explicit exception action confirms once", () => {
    const reviewed = createReviewedDraft("100", 10);
    const blocked = countFlowReducer(reviewed, { type: "REQUEST_SAVE" });
    const confirmed = countFlowReducer(blocked, { type: "CONFIRM_ANOMALY" });
    const duplicate = countFlowReducer(confirmed, { type: "CONFIRM_ANOMALY" });

    expect(selectIsAnomaly(reviewed)).toBe(true);
    expect(blocked.step).toBe("review");
    expect(blocked.anomalyDialogOpen).toBe(true);
    expect(blocked.confirmed).toHaveLength(0);
    expect(confirmed.step).toBe("success");
    expect(confirmed.confirmed).toHaveLength(1);
    expect(duplicate).toBe(confirmed);
  });

  it("does not fabricate an anomaly baseline when stock is missing or non-positive", () => {
    const unavailable = createReviewedDraft("100", null);
    const nonPositive = createReviewedDraft("100", 0);

    expect(selectIsAnomaly(unavailable)).toBe(false);
    expect(selectIsAnomaly(nonPositive)).toBe(false);
    expect(countFlowReducer(unavailable, { type: "REQUEST_SAVE" }).step).toBe("success");
    expect(countFlowReducer(nonPositive, { type: "REQUEST_SAVE" }).step).toBe("success");
  });
});
