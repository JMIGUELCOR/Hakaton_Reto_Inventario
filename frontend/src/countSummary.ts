import type { CountRecord } from "./countFlow";
import type { StockCatalog } from "./data/stock.types";

export interface CountSummaryMetrics {
  confirmedRecords: number;
  uniqueProductReferences: number;
  differingFromReferenceStock: number;
  confirmedAnomalies: number;
}

export interface CountSummaryEvent {
  recordId: string;
  productName: string;
  productReference: string;
  quantity: number;
  unit: string;
  expectedStock: number | null;
  difference: number | null;
  warehouseName: string;
  inventoryBaseName: string;
  anomalyConfirmed: boolean;
}

export interface CountSummary {
  metrics: CountSummaryMetrics;
  events: CountSummaryEvent[];
}

const CATALOG_DECIMAL_PLACES = 4;

function calculateStockDifference(quantity: number, referenceStock: number) {
  return Number((quantity - referenceStock).toFixed(CATALOG_DECIMAL_PLACES));
}

export function deriveCountSummary(
  records: readonly CountRecord[],
  catalog: StockCatalog,
): CountSummary {
  const events = records.flatMap((record) => {
    const product = catalog.getProductById(record.inventoryBaseId, record.productId);
    const warehouse = catalog.getWarehouseById(record.warehouseId);
    const inventoryBase = catalog.getInventoryBaseById(record.inventoryBaseId);

    if (!product || !warehouse || !inventoryBase) return [];

    return [
      {
        recordId: record.id,
        productName: product.identity.article,
        productReference: product.identity.articleNumber,
        quantity: record.quantity,
        unit: record.unit,
        expectedStock: record.referenceStock,
        difference:
          record.referenceStock === null
            ? null
            : calculateStockDifference(record.quantity, record.referenceStock),
        warehouseName: warehouse.name,
        inventoryBaseName: inventoryBase.displayName,
        anomalyConfirmed: record.anomalyConfirmed,
      },
    ];
  });

  return {
    metrics: {
      confirmedRecords: records.length,
      uniqueProductReferences: new Set(records.map((record) => record.productId)).size,
      differingFromReferenceStock: records.filter(
        (record) =>
          record.referenceStock !== null && record.quantity !== record.referenceStock,
      ).length,
      confirmedAnomalies: records.filter((record) => record.anomalyConfirmed).length,
    },
    events,
  };
}
