import { describe, expect, it } from "vitest";
import { matchVoiceToTablet, parseVoiceQuantity } from "../../src/domain/voice-match.js";

describe("parseVoiceQuantity", () => {
  it("reconoce dígitos literales", () => {
    expect(parseVoiceQuantity("90")).toBe(90);
    expect(parseVoiceQuantity("9")).toBe(9);
  });

  it("reconoce números en palabras (nueve → 9, noventa → 90)", () => {
    expect(parseVoiceQuantity("nueve")).toBe(9);
    expect(parseVoiceQuantity("noventa")).toBe(90);
  });

  it("reconoce compuestos (veintitrés, noventa y nueve, ciento veinte)", () => {
    expect(parseVoiceQuantity("veintitrés")).toBe(23);
    expect(parseVoiceQuantity("noventa y nueve")).toBe(99);
    expect(parseVoiceQuantity("ciento veinte")).toBe(120);
  });

  it("reconoce miles (dos mil quinientos)", () => {
    expect(parseVoiceQuantity("dos mil quinientos")).toBe(2500);
    expect(parseVoiceQuantity("mil")).toBe(1000);
  });

  it("reconoce decimales hablados y con dígitos", () => {
    expect(parseVoiceQuantity("nueve punto cinco")).toBe(9.5);
    expect(parseVoiceQuantity("9.5")).toBe(9.5);
    expect(parseVoiceQuantity("9,5")).toBe(9.5);
  });

  it("devuelve null si no reconoce nada útil (transcripción de baja confianza)", () => {
    expect(parseVoiceQuantity("xyz mmm eh")).toBeNull();
    expect(parseVoiceQuantity("")).toBeNull();
  });

  it("rechaza frases con palabras no numéricas para no inferir falsos números", () => {
    // "un momento" contiene "un" (=1) pero no es una cantidad; no debe dar 1.
    expect(parseVoiceQuantity("un momento")).toBeNull();
    expect(parseVoiceQuantity("nueve cajas")).toBeNull();
  });

  it("el camino de dígitos sí extrae el número aunque haya palabras alrededor", () => {
    expect(parseVoiceQuantity("9 cajas")).toBe(9);
  });
});

describe("matchVoiceToTablet", () => {
  it("coincide cuando voz y tablet son iguales", () => {
    const result = matchVoiceToTablet("nueve", 9);
    expect(result.vozValor).toBe(9);
    expect(result.coincide).toBe(true);
  });

  it("no coincide cuando difieren (el caso 'nueve' vs 90 digitado)", () => {
    const result = matchVoiceToTablet("nueve", 90);
    expect(result.vozValor).toBe(9);
    expect(result.coincide).toBe(false);
  });

  it("no compara (coincide=null) si la transcripción no se reconoce, sin generar falsa alerta", () => {
    const result = matchVoiceToTablet("ruido incomprensible", 90);
    expect(result.vozValor).toBeNull();
    expect(result.coincide).toBeNull();
  });

  it("tolera pequeñas diferencias de punto flotante", () => {
    const result = matchVoiceToTablet("9.5", 9.5);
    expect(result.coincide).toBe(true);
  });
});
