/// <reference types="vite/client" />

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { App } from "./App";
import appStyles from "./styles.css?inline";
import generatedStock from "./data/stock-erp.generated.json";
import { createStockCatalog } from "./data/stockCatalog";
import type { CatalogInventoryBase, StockCatalog } from "./data/stock.types";

const stockCatalog = createStockCatalog(generatedStock);

function namePattern(value: string) {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  return new RegExp(escaped, "i");
}

async function chooseWarehouseAndSource(user: ReturnType<typeof userEvent.setup>) {
  const warehouse = stockCatalog.physicalWarehouses[0];
  const base = stockCatalog.inventoryBases[0];

  await user.click(screen.getByRole("button", { name: namePattern(warehouse.name) }));
  await user.click(screen.getByRole("button", { name: namePattern(base.displayName) }));

  return { warehouse, base };
}

async function enterQuantityWithKeypad(
  user: ReturnType<typeof userEvent.setup>,
  quantity: string,
) {
  const quantityDisplay = screen.getByRole("textbox", { name: "Cantidad contada" });
  expect(quantityDisplay).toHaveAttribute("readonly");

  const keypad = screen.getByLabelText("Teclado numérico");
  for (const key of quantity) {
    await user.click(within(keypad).getByRole("button", { name: key }));
  }

  expect(quantityDisplay).toHaveValue(quantity);
  return quantityDisplay;
}

function catalogWithMissingExpectedStock(): StockCatalog {
  const base = stockCatalog.inventoryBases[0];
  const original = stockCatalog.getProductsForBase(base.id);
  const unavailable = { ...original[0], referenceStock: null };
  const products = [unavailable, ...original.slice(1)];

  return {
    ...stockCatalog,
    getProductsForBase: (baseId) =>
      baseId === base.id ? products : stockCatalog.getProductsForBase(baseId),
    getProductById: (baseId, productId) =>
      baseId === base.id && productId === unavailable.identity.id
        ? unavailable
        : stockCatalog.getProductById(baseId, productId),
  };
}

describe("automatic inventory selection flow", () => {
  it.each([
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1180, height: 820 },
    { width: 1366, height: 768 },
  ])(
    "uses a full-width min-height surface with browser-owned scrolling at $width×$height",
    ({ width, height }) => {
      Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
      Object.defineProperty(window, "innerHeight", { configurable: true, value: height });
      window.dispatchEvent(new Event("resize"));

      const style = document.createElement("style");
      style.textContent = appStyles;
      document.head.append(style);

      try {
        render(<App />);
        const shell = screen.getByRole("main");
        const surface = shell.firstElementChild;
        if (!(surface instanceof HTMLElement)) {
          throw new Error("The application surface is missing");
        }

        const shellStyle = getComputedStyle(shell);
        const surfaceStyle = getComputedStyle(surface);

        expect(shellStyle.width).toBe("100%");
        expect(shellStyle.minHeight).toBe("100dvh");
        expect(shellStyle.padding).toBe("0px");
        expect(surfaceStyle.width).toBe("100%");
        expect(surfaceStyle.minHeight).toBe("100dvh");
        expect(surfaceStyle.maxWidth).toBe("none");
        expect(surfaceStyle.maxHeight).toBe("none");
        expect(surfaceStyle.borderWidth).toBe("0px");
        expect(["0", "0px"]).toContain(surfaceStyle.borderRadius);
        expect(surfaceStyle.boxShadow).toBe("none");
        expect(getComputedStyle(document.documentElement).overflow).not.toBe("hidden");
        expect(getComputedStyle(document.body).overflow).not.toBe("hidden");
      } finally {
        style.remove();
      }
    },
  );

  it("removes the redundant warehouse helper and keeps compact catalog rows fully understandable", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(
      screen.queryByText(
        "Tocá una bodega para avanzar automáticamente. La selección permanecerá visible en la siguiente pantalla.",
      ),
    ).not.toBeInTheDocument();

    const { base } = await chooseWarehouseAndSource(user);
    const product = stockCatalog.getProductsForBase(base.id)[0];
    const productRow = screen.getByRole("button", {
      name: namePattern(`${product.identity.articleNumber} ${product.identity.article}`),
    });
    expect(within(productRow).getByText(product.identity.article)).toBeVisible();

    const productData = within(productRow).getByRole("group", {
      name: namePattern(
        `Datos del producto: referencia ${product.identity.articleNumber}, unidad ${product.identity.unit}, stock esperado ${product.referenceStock}`,
      ),
    });
    expect(productData).toHaveTextContent(
      namePattern(
        `Ref. ${product.identity.articleNumber} · ${product.identity.unit} · SD ${product.referenceStock}`,
      ),
    );
    expect(within(productRow).getByText("→")).toBeVisible();
  });

  it("keeps unavailable stock explicit inside the compact selectable product row", async () => {
    const user = userEvent.setup();
    const catalog = catalogWithMissingExpectedStock();
    render(<App catalog={catalog} />);
    const warehouse = catalog.physicalWarehouses[0];
    const base = catalog.inventoryBases[0];
    const product = catalog.getProductsForBase(base.id)[0];

    await user.click(screen.getByRole("button", { name: namePattern(warehouse.name) }));
    await user.click(screen.getByRole("button", { name: namePattern(base.displayName) }));

    const productRow = screen.getByRole("button", {
      name: namePattern(`${product.identity.articleNumber} ${product.identity.article}`),
    });
    const productData = within(productRow).getByRole("group", {
      name: namePattern(
        `Datos del producto: referencia ${product.identity.articleNumber}, unidad ${product.identity.unit}, stock esperado No disponible`,
      ),
    });
    expect(productData).toHaveTextContent(
      namePattern(
        `Ref. ${product.identity.articleNumber} · ${product.identity.unit} · SD No disponible`,
      ),
    );
    expect(within(productRow).getByText("→")).toBeVisible();
  });

  it.each([
    { width: 390, height: 844 },
    { width: 412, height: 915 },
  ])(
    "uses browser-owned document scrolling with final source and product content reachable at $width×$height",
    async ({ width, height }) => {
      Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
      Object.defineProperty(window, "innerHeight", { configurable: true, value: height });
      window.dispatchEvent(new Event("resize"));

      const user = userEvent.setup();
      render(<App />);
      const warehouse = stockCatalog.physicalWarehouses[0];
      const base = stockCatalog.inventoryBases[0];
      const finalSource = stockCatalog.inventoryBases.at(-1);
      const finalProduct = stockCatalog.getProductsForBase(base.id).at(-1);

      if (!finalSource || !finalProduct) throw new Error("Missing final catalog fixture content");

      await user.click(screen.getByRole("button", { name: namePattern(warehouse.name) }));

      expect.soft(
        screen.queryByText(
          "Tocá una fuente para abrir inmediatamente el catálogo. Bodega e inventario base quedarán visibles arriba.",
        ),
      ).not.toBeInTheDocument();

      expect(screen.queryAllByRole("region", {
        name: "Contenido desplazable",
      })).toHaveLength(0);

      expect(
        screen.getByRole("button", {
          name: namePattern(finalSource.displayName),
        }),
      ).toBeVisible();

      await user.click(
        screen.getByRole("button", {
          name: namePattern(base.displayName),
        }),
      );

      expect(screen.queryAllByRole("region", {
        name: "Contenido desplazable",
      })).toHaveLength(0);
      expect(
        screen.getByRole("button", {
          name: namePattern(
            `${finalProduct.identity.articleNumber} ${finalProduct.identity.article}`,
          ),
        }),
      ).toBeVisible();
    },
  );

  it("auto-advances warehouse, source, and product selections once with progressive context", async () => {
    const user = userEvent.setup();
    render(<App />);
    const warehouse = stockCatalog.physicalWarehouses[0];
    const base = stockCatalog.inventoryBases[0];
    const product = stockCatalog.getProductsForBase(base.id)[0];

    expect(screen.getByRole("heading", { name: "¿Dónde estás contando?" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: namePattern(warehouse.name) }));

    expect(screen.getByRole("heading", { name: "¿Qué fuente vas a utilizar?" })).toBeVisible();
    const contextAfterWarehouse = screen.getByRole("region", { name: "Contexto del conteo" });
    expect(contextAfterWarehouse).toHaveTextContent(namePattern(warehouse.name));
    expect(within(contextAfterWarehouse).getByText("Sin seleccionar")).toBeVisible();
    expect(within(contextAfterWarehouse).getByText("0 conteos")).toBeVisible();

    await user.click(screen.getByRole("button", { name: namePattern(base.displayName) }));
    expect(screen.getByRole("heading", { name: "¿Qué producto vas a contar?" })).toBeVisible();
    expect(within(screen.getByRole("region", { name: "Contexto del conteo" })).getByText(base.displayName)).toBeVisible();

    await user.click(
      screen.getByRole("button", {
        name: namePattern(`${product.identity.articleNumber} ${product.identity.article}`),
      }),
    );
    expect(screen.getByRole("heading", { name: "Ingresá la cantidad encontrada" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "¿Qué producto vas a contar?" })).not.toBeInTheDocument();
  });

  it("shows an empty state when the selected source has no identified references", async () => {
    const user = userEvent.setup();
    const emptyBase: CatalogInventoryBase = {
      id: "empty-base",
      displayName: "Fuente vacía",
      sourceSheet: "EMPTY",
      purpose: "Test",
      physicalWarehouseRelationship: "independent-unconfirmed",
    };
    const emptyCatalog: StockCatalog = {
      ...stockCatalog,
      inventoryBases: [emptyBase],
      getInventoryBaseById: (id) => (id === emptyBase.id ? emptyBase : undefined),
      getProductById: () => undefined,
      getProductsForBase: () => [],
    };

    render(<App catalog={emptyCatalog} />);
    const warehouse = emptyCatalog.physicalWarehouses[0];
    await user.click(screen.getByRole("button", { name: namePattern(warehouse.name) }));
    await user.click(screen.getByRole("button", { name: /Fuente vacía/i }));

    expect(
      screen.getByText("Esta fuente no tiene referencias identificadas para seleccionar."),
    ).toBeVisible();
  });

  it("keeps product identity and reference stock separate and makes correction explicit", async () => {
    const user = userEvent.setup();
    render(<App />);
    const { base } = await chooseWarehouseAndSource(user);
    const product = stockCatalog.getProductsForBase(base.id)[0];

    await user.click(
      screen.getByRole("button", {
        name: namePattern(`${product.identity.articleNumber} ${product.identity.article}`),
      }),
    );
    expect(screen.getByText(product.identity.articleNumber)).toBeVisible();
    expect(screen.getAllByText(product.identity.unit).length).toBeGreaterThan(0);

    await enterQuantityWithKeypad(user, "1");
    await user.click(screen.getByRole("button", { name: "Revisar cantidad" }));

    const referenceBlock = screen.getByTestId("reference-stock");
    expect(within(referenceBlock).getByText("Stock esperado")).toBeVisible();
    expect(within(referenceBlock).getByText(`1 ${product.identity.unit}`)).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Corregir" }));
    expect(screen.getByRole("textbox", { name: "Cantidad contada" })).toHaveValue("1");
  });

  it("shows unavailable expected stock during review without inventing an anomaly baseline", async () => {
    const user = userEvent.setup();
    const catalog = catalogWithMissingExpectedStock();
    render(<App catalog={catalog} />);
    const warehouse = catalog.physicalWarehouses[0];
    const base = catalog.inventoryBases[0];
    const product = catalog.getProductsForBase(base.id)[0];

    await user.click(screen.getByRole("button", { name: namePattern(warehouse.name) }));
    await user.click(screen.getByRole("button", { name: namePattern(base.displayName) }));
    await user.click(
      screen.getByRole("button", {
        name: namePattern(`${product.identity.articleNumber} ${product.identity.article}`),
      }),
    );
    await enterQuantityWithKeypad(user, "100");
    await user.click(screen.getByRole("button", { name: "Revisar cantidad" }));

    const expectedStock = screen.getByTestId("reference-stock");
    expect(within(expectedStock).getByText("No disponible")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Validar y guardar" }));
    expect(screen.queryByRole("dialog", { name: /inusual/i })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Conteo confirmado" })).toBeVisible();
  });

  it("preserves the complete counting context when the viewport reflows", async () => {
    const user = userEvent.setup();
    render(<App />);
    const warehouse = stockCatalog.physicalWarehouses[0];
    const base = stockCatalog.inventoryBases[0];

    await user.click(screen.getByRole("button", { name: namePattern(warehouse.name) }));
    await user.click(screen.getByRole("button", { name: namePattern(base.displayName) }));

    for (const [width, height] of [
      [1180, 820],
      [390, 844],
    ]) {
      Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
      Object.defineProperty(window, "innerHeight", { configurable: true, value: height });
      window.dispatchEvent(new Event("resize"));

      const context = screen.getByRole("region", { name: "Contexto del conteo" });
      expect(within(context).getByText(namePattern(warehouse.name))).toBeVisible();
      expect(within(context).getByText(base.displayName)).toBeVisible();
      expect(within(context).getByText("0 conteos")).toBeVisible();
    }
  });

  it("matches the approved capture landmarks and explicit actions from screens 1 through 7", async () => {
    const user = userEvent.setup();
    render(<App />);
    const warehouse = stockCatalog.physicalWarehouses[0];
    const base = stockCatalog.inventoryBases[0];
    const product = stockCatalog.getProductsForBase(base.id)[0];

    expect(screen.getByRole("heading", { name: "¿Dónde estás contando?" })).toBeVisible();
    expect(screen.queryByRole("region", { name: "Contexto del conteo" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: namePattern(warehouse.name) }));
    expect(screen.getByRole("heading", { name: "¿Qué fuente vas a utilizar?" })).toBeVisible();
    expect(screen.getByText("Sin seleccionar")).toBeVisible();

    await user.click(screen.getByRole("button", { name: namePattern(base.displayName) }));
    expect(screen.getByRole("heading", { name: "¿Qué producto vas a contar?" })).toBeVisible();
    expect(screen.getByRole("group", { name: "Productos disponibles" })).toBeVisible();
    expect(screen.queryByLabelText("Acciones de contexto")).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: namePattern(`${product.identity.articleNumber} ${product.identity.article}`),
      }),
    );
    expect(screen.getByRole("heading", { name: "Ingresá la cantidad encontrada" })).toBeVisible();
    expect(screen.getByText("Producto seleccionado")).toBeVisible();
    expect(screen.getByLabelText("Teclado numérico")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Elegir otro producto" }),
    ).not.toBeInTheDocument();

    await enterQuantityWithKeypad(user, "100");
    await user.click(screen.getByRole("button", { name: "Revisar cantidad" }));
    expect(screen.getByRole("heading", { name: "Revisá el registro" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Corregir" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Validar y guardar" }));

    const anomaly = screen.getByRole("dialog", {
      name: "Esta cantidad parece inusual",
    });
    expect(within(anomaly).getByText(/Registraste/i)).toBeVisible();
    expect(within(anomaly).getAllByText(/Referencia/i).length).toBeGreaterThan(0);
    expect(within(anomaly).getByRole("button", { name: "Corregir cantidad" })).toBeVisible();
    await user.click(
      within(anomaly).getByRole("button", { name: "Confirmar excepción" }),
    );

    expect(screen.getByRole("heading", { name: "Conteo confirmado" })).toBeVisible();
    expect(screen.getByText("Producto")).toBeVisible();
    expect(screen.getByText("Referencia")).toBeVisible();
    expect(screen.getByText("Cantidad")).toBeVisible();
    expect(screen.getByRole("button", { name: "Contar otro producto" })).toBeVisible();
  });

  it("keeps confirmed progress when explicitly switching source or resetting context", async () => {
    const user = userEvent.setup();
    render(<App />);
    const { base } = await chooseWarehouseAndSource(user);
    const product = stockCatalog.getProductsForBase(base.id)[0];
    await user.click(
      screen.getByRole("button", {
        name: namePattern(`${product.identity.articleNumber} ${product.identity.article}`),
      }),
    );
    await enterQuantityWithKeypad(user, "1");
    await user.click(screen.getByRole("button", { name: "Revisar cantidad" }));
    await user.click(screen.getByRole("button", { name: "Validar y guardar" }));

    expect(
      within(screen.getByRole("region", { name: "Contexto del conteo" })).getByText(
        "1 conteo",
      ),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Contar otro producto" }));
    await user.click(
      screen.getByRole("button", {
        name: namePattern(`Cambiar inventario base ${base.displayName}`),
      }),
    );
    expect(screen.getByRole("heading", { name: "¿Qué fuente vas a utilizar?" })).toBeVisible();
    expect(screen.getByText("1 conteo")).toBeVisible();

    await user.click(
      screen.getByRole("button", {
        name: namePattern("Reiniciar contexto desde bodega física"),
      }),
    );
    await user.click(screen.getByRole("button", { name: "Confirmar reinicio" }));
    expect(screen.getByRole("heading", { name: "¿Dónde estás contando?" })).toBeVisible();

    const warehouse = stockCatalog.physicalWarehouses[0];
    await user.click(screen.getByRole("button", { name: namePattern(warehouse.name) }));
    expect(screen.getByText("1 conteo")).toBeVisible();
  });

  it("moves focus into context dialogs and returns it when the dialog is cancelled", async () => {
    const user = userEvent.setup();
    render(<App />);
    const warehouse = stockCatalog.physicalWarehouses[0];
    await user.click(screen.getByRole("button", { name: namePattern(warehouse.name) }));
    const resetTrigger = screen.getByRole("button", {
      name: namePattern("Reiniciar contexto desde bodega física"),
    });

    await user.click(resetTrigger);
    expect(screen.getByRole("button", { name: "Confirmar reinicio" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Mantener contexto" }));

    expect(resetTrigger).toHaveFocus();
  });

  it("blocks an anomalous save until the user explicitly confirms the exception", async () => {
    const user = userEvent.setup();
    render(<App />);
    const { base } = await chooseWarehouseAndSource(user);
    const product = stockCatalog.getProductsForBase(base.id)[0];
    await user.click(
      screen.getByRole("button", {
        name: namePattern(`${product.identity.articleNumber} ${product.identity.article}`),
      }),
    );
    await enterQuantityWithKeypad(user, "100");
    await user.click(screen.getByRole("button", { name: "Revisar cantidad" }));
    await user.click(screen.getByRole("button", { name: "Validar y guardar" }));

    expect(screen.getByRole("dialog", { name: "Esta cantidad parece inusual" })).toBeVisible();
    expect(screen.getByText("0 conteos")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Confirmar excepción" }));

    expect(screen.getByRole("heading", { name: "Conteo confirmado" })).toBeVisible();
    expect(screen.getByText("1 conteo")).toBeVisible();
  });

  it("defines a visible focus-within treatment for the read-only quantity display", async () => {
    const user = userEvent.setup();
    render(<App />);
    const { base } = await chooseWarehouseAndSource(user);
    const product = stockCatalog.getProductsForBase(base.id)[0];

    await user.click(
      screen.getByRole("button", {
        name: namePattern(`${product.identity.articleNumber} ${product.identity.article}`),
      }),
    );

    const quantityDisplay = screen.getByRole("textbox", { name: "Cantidad contada" });
    expect(quantityDisplay).toHaveAttribute("readonly");
    quantityDisplay.focus();
    expect(quantityDisplay).toHaveFocus();

    const focusWithinRule = appStyles.match(
      /\.quantity-box:focus-within\s*\{([^}]*)\}/,
    )?.[1];
    expect(focusWithinRule).toMatch(/outline:\s*3px solid var\(--blue\)/);
    expect(focusWithinRule).toMatch(/outline-offset:\s*3px/);
  });

  it("opens an accessible empty session summary from the zero-count context control", async () => {
    const user = userEvent.setup();
    render(<App />);
    const warehouse = stockCatalog.physicalWarehouses[0];

    await user.click(screen.getByRole("button", { name: namePattern(warehouse.name) }));
    const summaryButton = screen.getByRole("button", {
      name: /0 conteos.*Ver resumen/i,
    });
    expect(summaryButton).toHaveTextContent("0 conteos");
    expect(summaryButton).toHaveTextContent("Ver resumen");
    expect(within(summaryButton).getByText("→")).toBeVisible();

    await user.click(summaryButton);

    expect(screen.getByRole("heading", { name: "Resumen de la sesión" })).toBeVisible();
    expect(screen.getByText("Todavía no hay conteos confirmados.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Volver al conteo" })).toBeVisible();
  });

  it("returns to the exact quantity draft and review step without changing the draft", async () => {
    const user = userEvent.setup();
    render(<App />);
    const { base } = await chooseWarehouseAndSource(user);
    const product = stockCatalog.getProductsForBase(base.id)[0];

    await user.click(
      screen.getByRole("button", {
        name: namePattern(`${product.identity.articleNumber} ${product.identity.article}`),
      }),
    );
    await enterQuantityWithKeypad(user, "12");

    await user.click(screen.getByRole("button", { name: /0 conteos.*Ver resumen/i }));
    await user.click(screen.getByRole("button", { name: "Volver al conteo" }));
    expect(screen.getByRole("heading", { name: "Ingresá la cantidad encontrada" })).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Cantidad contada" })).toHaveValue("12");

    await user.click(screen.getByRole("button", { name: "Revisar cantidad" }));
    await user.click(screen.getByRole("button", { name: /0 conteos.*Ver resumen/i }));
    await user.click(screen.getByRole("button", { name: "Volver al conteo" }));
    expect(screen.getByRole("heading", { name: "Revisá el registro" })).toBeVisible();
    expect(screen.getByText(`12 ${product.identity.unit}`)).toBeVisible();
  });

  it("shows confirmed session metrics and event details after saving a count", async () => {
    const user = userEvent.setup();
    render(<App />);
    const { warehouse, base } = await chooseWarehouseAndSource(user);
    const product = stockCatalog.getProductsForBase(base.id)[0];

    await user.click(
      screen.getByRole("button", {
        name: namePattern(`${product.identity.articleNumber} ${product.identity.article}`),
      }),
    );
    await enterQuantityWithKeypad(user, "1");
    await user.click(screen.getByRole("button", { name: "Revisar cantidad" }));
    await user.click(screen.getByRole("button", { name: "Validar y guardar" }));
    await user.click(screen.getByRole("button", { name: /1 conteo.*Ver resumen/i }));

    expect(screen.getByRole("heading", { name: "Resumen de la sesión" })).toBeVisible();
    expect(screen.getByText("Conteos confirmados").nextElementSibling).toHaveTextContent("1");
    expect(screen.getByText("Referencias únicas").nextElementSibling).toHaveTextContent("1");
    const event = screen.getByRole("article", {
      name: namePattern(`Conteo ${product.identity.articleNumber}`),
    });
    expect(event).toHaveTextContent(product.identity.article);
    expect(event).toHaveTextContent(product.identity.articleNumber);
    expect(event).toHaveTextContent(namePattern(warehouse.name));
    expect(event).toHaveTextContent(base.displayName);
  });

  it("shows stock differences at catalog precision without floating-point noise", async () => {
    const user = userEvent.setup();
    render(<App />);
    const warehouse = stockCatalog.physicalWarehouses[0];
    const base = stockCatalog.inventoryBases.find(
      (candidate) => candidate.displayName === "Restaurante Fuentes Ayb",
    );
    if (!base) throw new Error("Precision fixture base is missing");
    const product = stockCatalog
      .getProductsForBase(base.id)
      .find((candidate) => candidate.identity.articleNumber === "7290");
    if (!product) throw new Error("Precision fixture product is missing");

    await user.click(screen.getByRole("button", { name: namePattern(warehouse.name) }));
    await user.click(screen.getByRole("button", { name: namePattern(base.displayName) }));
    await user.click(
      screen.getByRole("button", {
        name: namePattern(`${product.identity.articleNumber} ${product.identity.article}`),
      }),
    );
    await enterQuantityWithKeypad(user, "851");
    await user.click(screen.getByRole("button", { name: "Revisar cantidad" }));
    await user.click(screen.getByRole("button", { name: "Validar y guardar" }));
    await user.click(screen.getByRole("button", { name: /1 conteo.*Ver resumen/i }));

    const event = screen.getByRole("article", { name: "Conteo 7290" });
    expect(event).toHaveTextContent("-0,4316 Liter");
    expect(event).not.toHaveTextContent("-0,4316000000000031");
  });

  it("fails closed with a visible error instead of presenting unreconciled data", () => {
    render(<App catalog={null} catalogError={new Error("fixture drift")} />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "No se pudo validar el catálogo de inventario.",
    );
    expect(screen.getByText("fixture drift")).toBeVisible();
  });
});
