# Stock Data Audit

## Authoritative Source

- Workbook: `contexto/BODEGAS Y STOCK.xlsx`
- Derived source: `contexto/stock-erp.json`
- Derived-source SHA-256: `055412df5ab6e5f5ec663617b1ed8a18826d2da9e1eba795f31bd930b6512ed0`
- Physical warehouse sheet: `BODEGAS DISPONIBLES`
- Inventory-base sheets: 8
- Relationship: `independent-unconfirmed`

The frontend fixture is generated deterministically from the derived JSON. The browser does not parse XLSX files, and no product, warehouse, inventory base, identity, or stock row is handcrafted.

## Reconciled Totals

| Definition | Count | Meaning |
|---|---:|---|
| Prior sequenced audit records | 1,407 | Rows with a positive `sourceSequence`; this was the prior extraction audit definition. |
| Current source-specific rows | 1,413 | Every `referenceStocks` row currently retained from the eight workbook sheets. |
| Reconciliation delta | 6 | Empty trailing workbook rows retained with a `sourceRow` but no `sourceSequence`. |
| Physical warehouses | 48 | Rows from `BODEGAS DISPONIBLES`; provenance row is `sourceSequence + 1`. |
| Inventory bases | 8 | Independent stock-source sheets. |
| Unique source identities | 1,048 | Source identity records before excluding unidentified selections. |
| Missing article numbers | 260 | Labeled `missing-article-number`; never assigned a new article identity and excluded from selection. |

The 1,407 and 1,413 totals are both correct for their stated definitions. The generator rejects any change to either total or any unexplained delta.

### Six unsequenced trailing rows

- `STOCK ALMACEN AYB ` row 272 (unidentified-stock-almacen-ayb-272)
- `STOCK RESTAURANTE FUENTES AYB` row 346 (unidentified-stock-restaurante-fuentes-ayb-346)
- `STOCK KIOSCO TAQUILLA AYB` row 60 (unidentified-stock-kiosco-taquilla-ayb-60)
- `STOCK KIOSCO PISCIGIROS AYB` row 58 (unidentified-stock-kiosco-piscigiros-ayb-58)
- `ZOOLOGICO` row 57 (unidentified-zoologico-57)
- `ZOOLOGICO SUMINISTROS` row 195 (unidentified-zoologico-suministros-195)

Two other completely blank source rows already have a positive sequence and are therefore included in both the prior 1,407 count and the current 1,413 count. They remain labeled as missing identity and are excluded from selectable products.

## Provenance and Independence Checks

- Every inventory stock row resolves to an existing source identity.
- Every inventory stock row retains its source sheet, workbook row, and source sequence where present.
- Sequenced rows satisfy `sourceRow = sourceSequence + 1`.
- Physical warehouses retain the source sequence used to derive their workbook row.
- All inventory bases declare `physicalWarehouseRelationship: independent-unconfirmed`.
- No warehouse-to-inventory-base mapping is inferred.
- Product identity fields (`Nr.Artículo`, `Artículo`, `Unidad`) remain separate from source-specific `SD`/`referenceStock`.
