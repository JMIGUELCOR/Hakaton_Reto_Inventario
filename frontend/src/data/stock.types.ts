export type PhysicalWarehouseRelationship = "independent-unconfirmed";
export type IdentityStatus = "identified" | "missing-article-number";

export interface RawStockSource {
  workbook: string;
  physicalWarehouseSheet: string;
  physicalWarehouseCount: number;
  inventoryBaseCount: number;
  relationshipNote: string;
}

export interface RawPhysicalWarehouse {
  id: string;
  sourceSequence: number;
  name: string;
}

export interface RawProductIdentity {
  id: string;
  articleNumber: string | null;
  article: string;
  unit: string;
  identityStatus: IdentityStatus;
}

export interface RawReferenceStock {
  referenceId: string;
  sourceRow: number;
  sourceSequence: number | null;
  referenceStock: number | "" | null;
}

export interface RawInventoryBase {
  id: string;
  displayName: string;
  sourceSheet: string;
  purpose: string;
  physicalWarehouseRelationship: PhysicalWarehouseRelationship;
  sourceHeaders: string[];
  referenceStocks: RawReferenceStock[];
}

export interface RawStockData {
  schemaVersion: string;
  purpose: string;
  source: RawStockSource;
  selectionModel: Record<string, unknown>;
  physicalWarehouses: RawPhysicalWarehouse[];
  references: RawProductIdentity[];
  inventoryBases: RawInventoryBase[];
}

export interface Provenance {
  workbook: string;
  sheet: string;
  row: number;
  sequence: number;
}

export interface ProductIdentity {
  id: string;
  articleNumber: string;
  article: string;
  unit: string;
  identityStatus: "identified";
}

export interface CatalogWarehouse {
  id: string;
  name: string;
  provenance: Provenance;
}

export interface CatalogInventoryBase {
  id: string;
  displayName: string;
  sourceSheet: string;
  purpose: string;
  physicalWarehouseRelationship: PhysicalWarehouseRelationship;
}

export interface CatalogProduct {
  identity: ProductIdentity;
  referenceStock: number | null;
  provenance: Provenance;
}

export interface CatalogSummary {
  physicalWarehouseCount: number;
  inventoryBaseCount: number;
  identityCount: number;
  sourceSpecificRowCount: number;
  missingArticleNumberCount: number;
  selectableIdentityCount: number;
}

export interface StockCatalog {
  relationship: PhysicalWarehouseRelationship;
  summary: CatalogSummary;
  physicalWarehouses: CatalogWarehouse[];
  inventoryBases: CatalogInventoryBase[];
  missingIdentities: RawProductIdentity[];
  getWarehouseById(id: string): CatalogWarehouse | undefined;
  getInventoryBaseById(id: string): CatalogInventoryBase | undefined;
  getProductById(baseId: string, productId: string): CatalogProduct | undefined;
  getProductsForBase(baseId: string): CatalogProduct[];
}
