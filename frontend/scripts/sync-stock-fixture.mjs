import { createHash } from "node:crypto";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

export const EXPECTED_COUNTS = Object.freeze({
  physicalWarehouses: 48,
  inventoryBases: 8,
  identities: 1_048,
  sourceSpecificRows: 1_413,
  priorSequencedRows: 1_407,
  missingArticleNumbers: 260,
});

const EXPECTED_RELATIONSHIP = "independent-unconfirmed";
const projectRootUrl = new URL("../../", import.meta.url);
const sourceUrl = new URL("contexto/stock-erp.json", projectRootUrl);
const workbookUrl = new URL("contexto/BODEGAS%20Y%20STOCK.xlsx", projectRootUrl);
const generatedUrl = new URL("frontend/src/data/stock-erp.generated.json", projectRootUrl);
const auditDocumentUrl = new URL("contexto/STOCK_DATA_AUDIT.md", projectRootUrl);

function invariant(condition, message) {
  if (!condition) {
    throw new Error(`Stock data validation failed — ${message}`);
  }
}

function isBlank(value) {
  return value === "" || value === null || value === undefined;
}

function stockRows(source) {
  return source.inventoryBases.flatMap((base) =>
    base.referenceStocks.map((stock) => ({
      inventoryBaseId: base.id,
      inventoryBaseName: base.displayName,
      sheet: base.sourceSheet,
      ...stock,
    })),
  );
}

export function auditStockData(source) {
  const identitiesById = new Map(source.references.map((identity) => [identity.id, identity]));
  const rows = stockRows(source);
  const unsequencedTrailingRows = rows
    .filter((row) => row.sourceSequence === null)
    .map((row) => {
      const identity = identitiesById.get(row.referenceId);
      return {
        inventoryBaseId: row.inventoryBaseId,
        sheet: row.sheet,
        sourceRow: row.sourceRow,
        sourceSequence: row.sourceSequence,
        referenceId: row.referenceId,
        isCompletelyBlank:
          Boolean(identity) &&
          isBlank(identity.articleNumber) &&
          isBlank(identity.article) &&
          isBlank(identity.unit) &&
          isBlank(row.referenceStock),
      };
    });
  const priorSequencedRows = rows.filter(
    (row) => Number.isInteger(row.sourceSequence) && row.sourceSequence > 0,
  ).length;

  return {
    currentSourceRows: rows.length,
    priorSequencedRows,
    reconciliationDelta: rows.length - priorSequencedRows,
    unsequencedTrailingRows,
  };
}

export function validateStockData(source) {
  invariant(source && typeof source === "object", "source must be an object");
  invariant(source.schemaVersion === "2.0", `schema version: expected 2.0, received ${source.schemaVersion}`);
  invariant(
    source.source?.workbook === "contexto/BODEGAS Y STOCK.xlsx",
    "workbook provenance must point to contexto/BODEGAS Y STOCK.xlsx",
  );
  invariant(
    source.source?.physicalWarehouseSheet === "BODEGAS DISPONIBLES",
    "physical warehouse sheet must be BODEGAS DISPONIBLES",
  );
  invariant(Array.isArray(source.physicalWarehouses), "physicalWarehouses must be an array");
  invariant(Array.isArray(source.references), "references must be an array");
  invariant(Array.isArray(source.inventoryBases), "inventoryBases must be an array");

  const audit = auditStockData(source);
  const missingArticleNumbers = source.references.filter(
    (identity) =>
      identity.identityStatus === "missing-article-number" && isBlank(identity.articleNumber),
  );
  const counts = {
    physicalWarehouses: source.physicalWarehouses.length,
    inventoryBases: source.inventoryBases.length,
    identities: source.references.length,
    sourceSpecificRows: audit.currentSourceRows,
    priorSequencedRows: audit.priorSequencedRows,
    missingArticleNumbers: missingArticleNumbers.length,
  };

  const countLabels = {
    physicalWarehouses: "physical warehouse count",
    inventoryBases: "inventory base count",
    identities: "identity count",
    sourceSpecificRows: "source-specific row count",
    priorSequencedRows: "prior sequenced row count",
    missingArticleNumbers: "missing article-number count",
  };
  for (const [name, expected] of Object.entries(EXPECTED_COUNTS)) {
    invariant(
      counts[name] === expected,
      `${countLabels[name]}: expected ${expected}, received ${counts[name]}`,
    );
  }

  invariant(
    source.source.physicalWarehouseCount === EXPECTED_COUNTS.physicalWarehouses,
    "physical warehouse metadata count does not match the source array",
  );
  invariant(
    source.source.inventoryBaseCount === EXPECTED_COUNTS.inventoryBases,
    "inventory base metadata count does not match the source array",
  );

  const warehouseIds = new Set();
  for (const warehouse of source.physicalWarehouses) {
    invariant(typeof warehouse.id === "string" && warehouse.id.length > 0, "warehouse id is missing");
    invariant(!warehouseIds.has(warehouse.id), `duplicate warehouse id ${warehouse.id}`);
    warehouseIds.add(warehouse.id);
    invariant(
      Number.isInteger(warehouse.sourceSequence) && warehouse.sourceSequence > 0,
      `warehouse ${warehouse.id} has invalid source sequence`,
    );
    invariant(typeof warehouse.name === "string" && warehouse.name.trim(), `warehouse ${warehouse.id} has no name`);
  }

  const identitiesById = new Map();
  for (const identity of source.references) {
    invariant(typeof identity.id === "string" && identity.id.length > 0, "reference id is missing");
    invariant(!identitiesById.has(identity.id), `duplicate reference id ${identity.id}`);
    identitiesById.set(identity.id, identity);
    if (identity.identityStatus === "identified") {
      invariant(!isBlank(identity.articleNumber), `identified reference ${identity.id} has no article number`);
      invariant(!isBlank(identity.article), `identified reference ${identity.id} has no article name`);
      invariant(!isBlank(identity.unit), `identified reference ${identity.id} has no unit`);
    } else {
      invariant(
        identity.identityStatus === "missing-article-number" && isBlank(identity.articleNumber),
        `reference ${identity.id} has an unsupported identity status`,
      );
    }
  }

  const inventoryBaseIds = new Set();
  const inventorySheets = [];
  for (const base of source.inventoryBases) {
    invariant(typeof base.id === "string" && base.id.length > 0, "inventory base id is missing");
    invariant(!inventoryBaseIds.has(base.id), `duplicate inventory base id ${base.id}`);
    inventoryBaseIds.add(base.id);
    invariant(
      base.physicalWarehouseRelationship === EXPECTED_RELATIONSHIP,
      `inventory base ${base.id} must remain ${EXPECTED_RELATIONSHIP}`,
    );
    invariant(typeof base.sourceSheet === "string" && base.sourceSheet.length > 0, `base ${base.id} has no source sheet`);
    invariant(!inventorySheets.includes(base.sourceSheet), `duplicate inventory sheet ${base.sourceSheet}`);
    inventorySheets.push(base.sourceSheet);

    const baseReferenceIds = new Set();
    for (const stock of base.referenceStocks) {
      invariant(
        identitiesById.has(stock.referenceId),
        `base ${base.id} references missing identity ${stock.referenceId}`,
      );
      invariant(!baseReferenceIds.has(stock.referenceId), `base ${base.id} repeats ${stock.referenceId}`);
      baseReferenceIds.add(stock.referenceId);
      invariant(
        Number.isInteger(stock.sourceRow) && stock.sourceRow >= 2,
        `base ${base.id} reference ${stock.referenceId} has invalid source row`,
      );
      if (stock.sourceSequence !== null) {
        invariant(
          Number.isInteger(stock.sourceSequence) &&
            stock.sourceSequence > 0 &&
            stock.sourceRow === stock.sourceSequence + 1,
          `base ${base.id} reference ${stock.referenceId} violates row = sequence + 1`,
        );
      }
    }
  }

  invariant(
    audit.reconciliationDelta === audit.unsequencedTrailingRows.length,
    "the 1,407-versus-1,413 reconciliation delta is unresolved",
  );
  invariant(
    audit.unsequencedTrailingRows.every((row) => row.isCompletelyBlank),
    "unsequenced source rows must be empty trailing workbook rows",
  );

  return {
    counts,
    workbook: source.source.workbook,
    physicalWarehouseSheet: source.source.physicalWarehouseSheet,
    inventorySheets,
    relationship: EXPECTED_RELATIONSHIP,
    audit,
  };
}

export function serializeStockData(source) {
  return `${JSON.stringify(source, null, 2)}\n`;
}

function sha256(content) {
  return createHash("sha256").update(content).digest("hex");
}

export function buildAuditDocument(source, validation, sourceContent) {
  const trailingRows = validation.audit.unsequencedTrailingRows
    .map((row) => `- \`${row.sheet}\` row ${row.sourceRow} (${row.referenceId})`)
    .join("\n");

  return `# Stock Data Audit

## Authoritative Source

- Workbook: \`${validation.workbook}\`
- Derived source: \`contexto/stock-erp.json\`
- Derived-source SHA-256: \`${sha256(sourceContent)}\`
- Physical warehouse sheet: \`${validation.physicalWarehouseSheet}\`
- Inventory-base sheets: ${validation.inventorySheets.length}
- Relationship: \`${validation.relationship}\`

The frontend fixture is generated deterministically from the derived JSON. The browser does not parse XLSX files, and no product, warehouse, inventory base, identity, or stock row is handcrafted.

## Reconciled Totals

| Definition | Count | Meaning |
|---|---:|---|
| Prior sequenced audit records | 1,407 | Rows with a positive \`sourceSequence\`; this was the prior extraction audit definition. |
| Current source-specific rows | 1,413 | Every \`referenceStocks\` row currently retained from the eight workbook sheets. |
| Reconciliation delta | 6 | Empty trailing workbook rows retained with a \`sourceRow\` but no \`sourceSequence\`. |
| Physical warehouses | 48 | Rows from \`${validation.physicalWarehouseSheet}\`; provenance row is \`sourceSequence + 1\`. |
| Inventory bases | 8 | Independent stock-source sheets. |
| Unique source identities | 1,048 | Source identity records before excluding unidentified selections. |
| Missing article numbers | 260 | Labeled \`missing-article-number\`; never assigned a new article identity and excluded from selection. |

The 1,407 and 1,413 totals are both correct for their stated definitions. The generator rejects any change to either total or any unexplained delta.

### Six unsequenced trailing rows

${trailingRows}

Two other completely blank source rows already have a positive sequence and are therefore included in both the prior 1,407 count and the current 1,413 count. They remain labeled as missing identity and are excluded from selectable products.

## Provenance and Independence Checks

- Every inventory stock row resolves to an existing source identity.
- Every inventory stock row retains its source sheet, workbook row, and source sequence where present.
- Sequenced rows satisfy \`sourceRow = sourceSequence + 1\`.
- Physical warehouses retain the source sequence used to derive their workbook row.
- All inventory bases declare \`physicalWarehouseRelationship: independent-unconfirmed\`.
- No warehouse-to-inventory-base mapping is inferred.
- Product identity fields (\`Nr.Artículo\`, \`Artículo\`, \`Unidad\`) remain separate from source-specific \`SD\`/\`referenceStock\`.
`;
}

async function sync({ checkOnly }) {
  await access(workbookUrl);
  const sourceContent = await readFile(sourceUrl, "utf8");
  const source = JSON.parse(sourceContent);
  const validation = validateStockData(source);
  const generatedContent = serializeStockData(source);
  const auditContent = buildAuditDocument(source, validation, sourceContent);

  if (checkOnly) {
    const [currentGenerated, currentAudit] = await Promise.all([
      readFile(generatedUrl, "utf8"),
      readFile(auditDocumentUrl, "utf8"),
    ]);
    invariant(currentGenerated === generatedContent, "generated frontend fixture is stale");
    invariant(currentAudit === auditContent, "stock data audit is stale");
  } else {
    await mkdir(new URL("frontend/src/data/", projectRootUrl), { recursive: true });
    await Promise.all([
      writeFile(generatedUrl, generatedContent),
      writeFile(auditDocumentUrl, auditContent),
    ]);
  }

  console.log(
    `${checkOnly ? "Checked" : "Generated"} ${validation.counts.sourceSpecificRows} rows, ` +
      `${validation.counts.identities} identities, ${validation.counts.missingArticleNumbers} missing article numbers.`,
  );
}

const isCli = process.argv[1] && fileURLToPath(import.meta.url) === fileURLToPath(new URL(`file://${process.argv[1]}`));
if (isCli) {
  sync({ checkOnly: process.argv.includes("--check") }).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
