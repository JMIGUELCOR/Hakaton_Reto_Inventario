import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  EXPECTED_COUNTS,
  auditStockData,
  serializeStockData,
  validateStockData,
} from "./sync-stock-fixture.mjs";

const sourceUrl = new URL("../../contexto/stock-erp.json", import.meta.url);

async function loadSource() {
  return JSON.parse(await readFile(sourceUrl, "utf8"));
}

test("reconciles the 1,407 sequenced audit records with all 1,413 source rows", async () => {
  const source = await loadSource();
  const audit = auditStockData(source);

  assert.deepEqual(
    {
      priorSequencedRows: audit.priorSequencedRows,
      currentSourceRows: audit.currentSourceRows,
      reconciliationDelta: audit.reconciliationDelta,
      unsequencedTrailingRows: audit.unsequencedTrailingRows.length,
    },
    {
      priorSequencedRows: 1_407,
      currentSourceRows: 1_413,
      reconciliationDelta: 6,
      unsequencedTrailingRows: 6,
    },
  );
  assert.ok(
    audit.unsequencedTrailingRows.every(
      (row) => row.sourceSequence === null && row.isCompletelyBlank,
    ),
  );
});

test("validates source totals, identities, and workbook provenance before generation", async () => {
  const source = await loadSource();
  const result = validateStockData(source);

  assert.deepEqual(result.counts, EXPECTED_COUNTS);
  assert.equal(result.workbook, "contexto/BODEGAS Y STOCK.xlsx");
  assert.equal(result.physicalWarehouseSheet, "BODEGAS DISPONIBLES");
  assert.equal(result.relationship, "independent-unconfirmed");
  assert.equal(result.inventorySheets.length, 8);
});

test("rejects an unresolved row-count drift and serializes deterministically", async () => {
  const source = await loadSource();
  const drifted = structuredClone(source);
  drifted.inventoryBases[0].referenceStocks.pop();

  assert.throws(
    () => validateStockData(drifted),
    /source-specific row count: expected 1413, received 1412/,
  );
  assert.equal(serializeStockData(source), serializeStockData(structuredClone(source)));
  assert.ok(serializeStockData(source).endsWith("\n"));
});

test("runs deterministic fixture checks before dev, test, and production builds", async () => {
  const packageJson = JSON.parse(
    await readFile(new URL("../package.json", import.meta.url), "utf8"),
  );
  const allDependencies = {
    ...packageJson.dependencies,
    ...packageJson.devDependencies,
  };

  assert.equal(packageJson.scripts["data:sync"], "node scripts/sync-stock-fixture.mjs");
  assert.equal(packageJson.scripts["data:check"], "node scripts/sync-stock-fixture.mjs --check");
  assert.equal(packageJson.scripts.predev, "npm run data:sync");
  assert.equal(packageJson.scripts.prebuild, "npm run data:sync");
  assert.equal(packageJson.scripts.pretest, "npm run data:check");
  assert.equal(allDependencies.xlsx, undefined);
  assert.equal(allDependencies.exceljs, undefined);
});
