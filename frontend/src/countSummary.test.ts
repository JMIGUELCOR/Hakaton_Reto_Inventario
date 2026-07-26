import { describe, expect, it } from "vitest";

import type { CountRecord } from "./countFlow";
import generatedStock from "./data/stock-erp.generated.json";
import { createStockCatalog } from "./data/stockCatalog";
import { deriveCountSummary } from "./countSummary";

const catalog = createStockCatalog(generatedStock);

function summaryFixture() {
  const firstBase = catalog.inventoryBases[0];
  const secondBase = catalog.inventoryBases[1];
  const firstWarehouse = catalog.physicalWarehouses[0];
  const secondWarehouse = catalog.physicalWarehouses[1];
  const firstProduct = catalog.getProductsForBase(firstBase.id)[0];
  const secondProduct = catalog.getProductsForBase(secondBase.id).find(
    (product) => product.identity.id !== firstProduct.identity.id,
  );
  const thirdProduct = catalog.getProductsForBase(firstBase.id).find(
    (product) =>
      product.identity.id !== firstProduct.identity.id &&
      product.identity.id !== secondProduct?.identity.id,
  );

  if (!secondProduct || !thirdProduct || firstProduct.referenceStock === null) {
    throw new Error("Summary fixture requires three resolved products and available stock");
  }

  const records: CountRecord[] = [
    {
      id: "count-1",
      warehouseId: firstWarehouse.id,
      inventoryBaseId: firstBase.id,
      productId: firstProduct.identity.id,
      quantity: firstProduct.referenceStock,
      unit: firstProduct.identity.unit,
      referenceStock: firstProduct.referenceStock,
      anomalyConfirmed: false,
    },
    {
      id: "count-2",
      warehouseId: secondWarehouse.id,
      inventoryBaseId: firstBase.id,
      productId: firstProduct.identity.id,
      quantity: firstProduct.referenceStock + 2,
      unit: "Caja",
      referenceStock: firstProduct.referenceStock,
      anomalyConfirmed: true,
    },
    {
      id: "count-3",
      warehouseId: secondWarehouse.id,
      inventoryBaseId: secondBase.id,
      productId: secondProduct.identity.id,
      quantity: (secondProduct.referenceStock ?? 0) + 3,
      unit: secondProduct.identity.unit,
      referenceStock: secondProduct.referenceStock,
      anomalyConfirmed: false,
    },
    {
      id: "count-4",
      warehouseId: firstWarehouse.id,
      inventoryBaseId: firstBase.id,
      productId: thirdProduct.identity.id,
      quantity: 9,
      unit: thirdProduct.identity.unit,
      referenceStock: null,
      anomalyConfirmed: false,
    },
  ];

  return {
    records,
    firstBase,
    firstWarehouse,
    firstProduct,
    secondProduct,
    thirdProduct,
  };
}

describe("count summary derivation", () => {
  it("derives session-wide metrics without merging repeated or mixed-unit events", () => {
    const { records } = summaryFixture();

    const summary = deriveCountSummary(records, catalog);

    expect(summary.metrics).toEqual({
      confirmedRecords: 4,
      uniqueProductReferences: 3,
      differingFromReferenceStock: 2,
      confirmedAnomalies: 1,
    });
    expect(summary.events).toHaveLength(4);
    expect(summary.events.map((event) => event.recordId)).toEqual([
      "count-1",
      "count-2",
      "count-3",
      "count-4",
    ]);
    expect(summary.events.slice(0, 2).map((event) => event.unit)).toEqual([
      records[0].unit,
      "Caja",
    ]);
  });

  it("keeps every event contextual and leaves unavailable stock and difference explicit", () => {
    const {
      records,
      firstBase,
      firstWarehouse,
      firstProduct,
      thirdProduct,
    } = summaryFixture();

    const summary = deriveCountSummary(records, catalog);

    expect(summary.events[0]).toMatchObject({
      productName: firstProduct.identity.article,
      productReference: firstProduct.identity.articleNumber,
      warehouseName: firstWarehouse.name,
      inventoryBaseName: firstBase.displayName,
      difference: 0,
      anomalyConfirmed: false,
    });
    expect(summary.events[1].difference).toBe(2);
    expect(summary.events[1].anomalyConfirmed).toBe(true);
    expect(summary.events[3]).toMatchObject({
      productName: thirdProduct.identity.article,
      expectedStock: null,
      difference: null,
    });
  });

  it("returns zero metrics and no rows for an empty session", () => {
    const summary = deriveCountSummary([], catalog);

    expect(summary.metrics).toEqual({
      confirmedRecords: 0,
      uniqueProductReferences: 0,
      differingFromReferenceStock: 0,
      confirmedAnomalies: 0,
    });
    expect(summary.events).toEqual([]);
  });

  it("rounds stock differences to the catalog's four-decimal precision", () => {
    const { records } = summaryFixture();
    const preciseRecord: CountRecord = {
      ...records[0],
      quantity: 851,
      referenceStock: 851.4316,
    };

    const summary = deriveCountSummary([preciseRecord], catalog);

    expect(summary.events[0].difference).toBe(-0.4316);
  });
});
