import { describe, expect, it } from "vitest";

import generatedStock from "./stock-erp.generated.json";
import {
  StockCatalogError,
  createStockCatalog,
  normalizeProductsForBase,
} from "./stockCatalog";
import type { RawInventoryBase, RawProductIdentity } from "./stock.types";

describe("stock catalog reconciliation", () => {
  it("reconciles every required source invariant without inferring a mapping", () => {
    const catalog = createStockCatalog(generatedStock);

    expect(catalog.summary).toEqual({
      physicalWarehouseCount: 48,
      inventoryBaseCount: 8,
      identityCount: 1_048,
      sourceSpecificRowCount: 1_413,
      missingArticleNumberCount: 260,
      selectableIdentityCount: 788,
    });
    expect(catalog.relationship).toBe("independent-unconfirmed");
    expect(
      catalog.inventoryBases.every(
        (base) => base.physicalWarehouseRelationship === "independent-unconfirmed",
      ),
    ).toBe(true);
  });

  it("keeps warehouse and selected-base product provenance with identity separate from stock", () => {
    const catalog = createStockCatalog(generatedStock);
    const warehouse = catalog.physicalWarehouses[0];
    const base = catalog.inventoryBases[0];
    const product = catalog.getProductsForBase(base.id)[0];

    expect(warehouse.provenance).toEqual({
      workbook: "contexto/BODEGAS Y STOCK.xlsx",
      sheet: "BODEGAS DISPONIBLES",
      row: 2,
      sequence: 1,
    });
    expect(product.identity).toEqual({
      id: "article-97503113",
      articleNumber: "97503113",
      article: "CALDERO RECORT TAPA 50X60 CM",
      unit: "Unidad",
      identityStatus: "identified",
    });
    expect(product.referenceStock).toBe(1);
    expect(product.provenance).toEqual({
      workbook: "contexto/BODEGAS Y STOCK.xlsx",
      sheet: "STOCK ALMACEN  SUMINISTROS",
      row: 2,
      sequence: 1,
    });
  });

  it("filters by source in stable workbook order and excludes all missing article numbers", () => {
    const catalog = createStockCatalog(generatedStock);
    const firstBase = catalog.inventoryBases[0];
    const secondBase = catalog.inventoryBases[1];
    const firstProducts = catalog.getProductsForBase(firstBase.id);
    const secondProducts = catalog.getProductsForBase(secondBase.id);

    expect(firstProducts).toHaveLength(290);
    expect(secondProducts).toHaveLength(191);
    expect(firstProducts.slice(0, 3).map((product) => product.provenance.row)).toEqual([2, 3, 4]);
    expect(
      [...firstProducts, ...secondProducts].every(
        (product) =>
          product.identity.identityStatus === "identified" &&
          product.identity.articleNumber.length > 0,
      ),
    ).toBe(true);
    expect(catalog.missingIdentities).toHaveLength(260);
    expect(catalog.missingIdentities[0].identityStatus).toBe("missing-article-number");
  });

  it("returns an empty result when a source contains only labeled missing identities", () => {
    const missingIdentity: RawProductIdentity = {
      id: "source-missing-row",
      articleNumber: null,
      article: "UNIDENTIFIED SOURCE ROW",
      unit: "Unidad",
      identityStatus: "missing-article-number",
    };
    const base: RawInventoryBase = {
      id: "empty-base",
      displayName: "Empty source",
      sourceSheet: "EMPTY SOURCE",
      purpose: "Test source",
      physicalWarehouseRelationship: "independent-unconfirmed",
      sourceHeaders: ["CANTIDAD", "Nr.Artículo", "Artículo", "Unidad", "SD"],
      referenceStocks: [
        {
          referenceId: missingIdentity.id,
          sourceRow: 2,
          sourceSequence: 1,
          referenceStock: "",
        },
      ],
    };

    expect(
      normalizeProductsForBase(
        base,
        new Map([[missingIdentity.id, missingIdentity]]),
        "contexto/BODEGAS Y STOCK.xlsx",
      ),
    ).toEqual([]);
  });

  it("fails closed when a reconciliation invariant drifts", () => {
    const invalid = structuredClone(generatedStock);
    invalid.physicalWarehouses.pop();

    expect(() => createStockCatalog(invalid)).toThrowError(StockCatalogError);
    expect(() => createStockCatalog(invalid)).toThrow(
      "physical warehouse count: expected 48, received 47",
    );
  });

  it("validates stock provenance before excluding a missing identity", () => {
    const invalid = structuredClone(generatedStock);
    const base = invalid.inventoryBases.find((candidate) =>
      candidate.referenceStocks.some((stock) => {
        const identity = invalid.references.find(
          (reference) => reference.id === stock.referenceId,
        );
        return identity?.identityStatus === "missing-article-number";
      }),
    );
    const stock = base?.referenceStocks.find((candidate) => {
      const identity = invalid.references.find(
        (reference) => reference.id === candidate.referenceId,
      );
      return identity?.identityStatus === "missing-article-number";
    });

    expect(base).toBeDefined();
    expect(stock).toBeDefined();
    if (!stock) throw new Error("Missing excluded stock row fixture");

    stock.sourceRow = 1;
    stock.sourceSequence = null;

    expect(() => createStockCatalog(invalid)).toThrowError(StockCatalogError);
    expect(() => createStockCatalog(invalid)).toThrow(
      /source row|source sequence|row = sequence|unsequenced-row provenance/,
    );
  });

  it.each(["", "   "])(
    "rejects inventory base source-sheet provenance %j before products are normalized",
    (sourceSheet) => {
      const invalid = structuredClone(generatedStock);
      const base = invalid.inventoryBases[0];
      base.sourceSheet = sourceSheet;

      expect(() => createStockCatalog(invalid)).toThrowError(StockCatalogError);
      expect(() => createStockCatalog(invalid)).toThrow(
        `inventory base ${base.id} has invalid source sheet provenance`,
      );
    },
  );
});
