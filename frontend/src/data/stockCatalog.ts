import generatedStock from "./stock-erp.generated.json";
import type {
  CatalogInventoryBase,
  CatalogProduct,
  CatalogWarehouse,
  RawInventoryBase,
  RawProductIdentity,
  RawStockData,
  StockCatalog,
} from "./stock.types";

const EXPECTED_COUNTS = {
  physicalWarehouses: 48,
  inventoryBases: 8,
  identities: 1_048,
  sourceSpecificRows: 1_413,
  missingArticleNumbers: 260,
} as const;

const EXPECTED_WORKBOOK = "contexto/BODEGAS Y STOCK.xlsx";
const EXPECTED_WAREHOUSE_SHEET = "BODEGAS DISPONIBLES";
const EXPECTED_RELATIONSHIP = "independent-unconfirmed" as const;

export class StockCatalogError extends Error {
  constructor(message: string) {
    super(`Stock catalog reconciliation failed — ${message}`);
    this.name = "StockCatalogError";
  }
}

function assertCatalog(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new StockCatalogError(message);
  }
}

function assertCount(label: string, actual: number, expected: number) {
  assertCatalog(actual === expected, `${label}: expected ${expected}, received ${actual}`);
}

function isMissingIdentity(identity: RawProductIdentity) {
  return (
    identity.identityStatus === "missing-article-number" &&
    (identity.articleNumber === "" || identity.articleNumber === null)
  );
}

export function normalizeProductsForBase(
  base: RawInventoryBase,
  identitiesById: ReadonlyMap<string, RawProductIdentity>,
  workbook: string,
): CatalogProduct[] {
  const products: CatalogProduct[] = [];

  for (const stock of base.referenceStocks) {
    const identity = identitiesById.get(stock.referenceId);
    assertCatalog(identity, `missing identity ${stock.referenceId} in ${base.id}`);
    assertCatalog(
      Number.isInteger(stock.sourceRow) && stock.sourceRow >= 2,
      `product ${identity.id} has an invalid source row`,
    );
    if (stock.sourceSequence === null) {
      assertCatalog(
        isMissingIdentity(identity) &&
          identity.article.trim() === "" &&
          identity.unit.trim() === "" &&
          stock.referenceStock === "" &&
          stock.sourceRow === base.referenceStocks.length + 1,
        `product ${identity.id} has invalid unsequenced-row provenance`,
      );
    } else {
      assertCatalog(
        Number.isInteger(stock.sourceSequence) && stock.sourceSequence > 0,
        `product ${identity.id} has invalid source sequence`,
      );
      assertCatalog(
        stock.sourceRow === stock.sourceSequence + 1,
        `product ${identity.id} violates row = sequence + 1`,
      );
    }

    if (isMissingIdentity(identity)) continue;

    assertCatalog(identity.identityStatus === "identified", `unsupported identity status for ${identity.id}`);
    assertCatalog(
      typeof identity.articleNumber === "string" && identity.articleNumber.length > 0,
      `identified product ${identity.id} has no article number`,
    );
    assertCatalog(identity.article.trim().length > 0, `identified product ${identity.id} has no article name`);
    assertCatalog(identity.unit.trim().length > 0, `identified product ${identity.id} has no unit`);
    assertCatalog(
      stock.sourceSequence !== null,
      `selectable product ${identity.id} has no source sequence`,
    );

    products.push({
      identity: {
        id: identity.id,
        articleNumber: identity.articleNumber,
        article: identity.article,
        unit: identity.unit,
        identityStatus: "identified",
      },
      referenceStock:
        typeof stock.referenceStock === "number" && Number.isFinite(stock.referenceStock)
          ? stock.referenceStock
          : null,
      provenance: {
        workbook,
        sheet: base.sourceSheet,
        row: stock.sourceRow,
        sequence: stock.sourceSequence,
      },
    });
  }

  return products;
}

export function createStockCatalog(rawData: unknown): StockCatalog {
  const source = rawData as RawStockData;
  assertCatalog(source?.schemaVersion === "2.0", "unsupported source schema");
  assertCatalog(source.source?.workbook === EXPECTED_WORKBOOK, "unexpected workbook provenance");
  assertCatalog(
    source.source?.physicalWarehouseSheet === EXPECTED_WAREHOUSE_SHEET,
    "unexpected physical warehouse sheet",
  );
  assertCatalog(Array.isArray(source.physicalWarehouses), "physical warehouses are missing");
  assertCatalog(Array.isArray(source.inventoryBases), "inventory bases are missing");
  assertCatalog(Array.isArray(source.references), "product identities are missing");

  const sourceSpecificRowCount = source.inventoryBases.reduce(
    (total, base) => total + base.referenceStocks.length,
    0,
  );
  const missingIdentities = source.references.filter(isMissingIdentity);
  const selectableIdentityCount = source.references.filter(
    (identity) => identity.identityStatus === "identified",
  ).length;

  assertCount(
    "physical warehouse count",
    source.physicalWarehouses.length,
    EXPECTED_COUNTS.physicalWarehouses,
  );
  assertCount("inventory base count", source.inventoryBases.length, EXPECTED_COUNTS.inventoryBases);
  assertCount("identity count", source.references.length, EXPECTED_COUNTS.identities);
  assertCount(
    "source-specific row count",
    sourceSpecificRowCount,
    EXPECTED_COUNTS.sourceSpecificRows,
  );
  assertCount(
    "missing article-number count",
    missingIdentities.length,
    EXPECTED_COUNTS.missingArticleNumbers,
  );

  const identitiesById = new Map(source.references.map((identity) => [identity.id, identity]));
  assertCatalog(identitiesById.size === source.references.length, "duplicate product identity id");

  const physicalWarehouses: CatalogWarehouse[] = source.physicalWarehouses.map((warehouse) => {
    assertCatalog(
      Number.isInteger(warehouse.sourceSequence) && warehouse.sourceSequence > 0,
      `warehouse ${warehouse.id} has invalid source sequence`,
    );
    return {
      id: warehouse.id,
      name: warehouse.name,
      provenance: {
        workbook: source.source.workbook,
        sheet: source.source.physicalWarehouseSheet,
        row: warehouse.sourceSequence + 1,
        sequence: warehouse.sourceSequence,
      },
    };
  });

  const inventoryBases: CatalogInventoryBase[] = source.inventoryBases.map((base) => {
    assertCatalog(
      typeof base.sourceSheet === "string" && base.sourceSheet.trim().length > 0,
      `inventory base ${base.id} has invalid source sheet provenance`,
    );
    assertCatalog(
      base.physicalWarehouseRelationship === EXPECTED_RELATIONSHIP,
      `inventory base ${base.id} inferred an unsupported warehouse relationship`,
    );
    return {
      id: base.id,
      displayName: base.displayName,
      sourceSheet: base.sourceSheet,
      purpose: base.purpose,
      physicalWarehouseRelationship: base.physicalWarehouseRelationship,
    };
  });

  const warehouseById = new Map(physicalWarehouses.map((warehouse) => [warehouse.id, warehouse]));
  const inventoryBaseById = new Map(inventoryBases.map((base) => [base.id, base]));
  assertCatalog(warehouseById.size === physicalWarehouses.length, "duplicate physical warehouse id");
  assertCatalog(inventoryBaseById.size === inventoryBases.length, "duplicate inventory base id");

  const productsByBaseId = new Map(
    source.inventoryBases.map((base) => [
      base.id,
      normalizeProductsForBase(base, identitiesById, source.source.workbook),
    ]),
  );
  const productByBaseAndId = new Map<string, CatalogProduct>();
  for (const [baseId, products] of productsByBaseId) {
    for (const product of products) {
      const key = `${baseId}:${product.identity.id}`;
      assertCatalog(!productByBaseAndId.has(key), `duplicate source product ${key}`);
      productByBaseAndId.set(key, product);
    }
  }

  return {
    relationship: EXPECTED_RELATIONSHIP,
    summary: {
      physicalWarehouseCount: physicalWarehouses.length,
      inventoryBaseCount: inventoryBases.length,
      identityCount: source.references.length,
      sourceSpecificRowCount,
      missingArticleNumberCount: missingIdentities.length,
      selectableIdentityCount,
    },
    physicalWarehouses,
    inventoryBases,
    missingIdentities,
    getWarehouseById: (id) => warehouseById.get(id),
    getInventoryBaseById: (id) => inventoryBaseById.get(id),
    getProductById: (baseId, productId) => productByBaseAndId.get(`${baseId}:${productId}`),
    getProductsForBase: (baseId) => productsByBaseId.get(baseId) ?? [],
  };
}

export type StockCatalogLoadResult =
  | { catalog: StockCatalog; error: null }
  | { catalog: null; error: Error };

export const stockCatalogResult: StockCatalogLoadResult = (() => {
  try {
    return { catalog: createStockCatalog(generatedStock), error: null };
  } catch (error) {
    return {
      catalog: null,
      error: error instanceof Error ? error : new Error("Unknown stock catalog error"),
    };
  }
})();
