const UNIDADES: Record<string, number> = {
  cero: 0,
  un: 1,
  uno: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
};

const DIEZ_A_DIECINUEVE: Record<string, number> = {
  diez: 10,
  once: 11,
  doce: 12,
  trece: 13,
  catorce: 14,
  quince: 15,
  dieciseis: 16,
  diecisiete: 17,
  dieciocho: 18,
  diecinueve: 19,
};

const VEINTI: Record<string, number> = {
  veinte: 20,
  veintiuno: 21,
  veintiun: 21,
  veintidos: 22,
  veintitres: 23,
  veinticuatro: 24,
  veinticinco: 25,
  veintiseis: 26,
  veintisiete: 27,
  veintiocho: 28,
  veintinueve: 29,
};

const DECENAS: Record<string, number> = {
  treinta: 30,
  cuarenta: 40,
  cincuenta: 50,
  sesenta: 60,
  setenta: 70,
  ochenta: 80,
  noventa: 90,
};

const CIENTOS: Record<string, number> = {
  cien: 100,
  ciento: 100,
  doscientos: 200,
  trescientos: 300,
  cuatrocientos: 400,
  quinientos: 500,
  seiscientos: 600,
  setecientos: 700,
  ochocientos: 800,
  novecientos: 900,
};

function stripAccents(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/**
 * Convierte un número escrito en palabras en español a un valor numérico.
 * Cubre el rango habitual de un conteo de bodega (0–999999, con decimales
 * simples tipo "nueve punto cinco"). No pretende ser un parser NLP completo:
 * es determinístico y suficiente para cotejar cantidades (spec 001, US5).
 */
function parseSpanishWords(text: string): number | null {
  const words = stripAccents(text.toLowerCase())
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w && w !== "y");

  if (words.length === 0) return null;

  let total = 0;
  let current = 0;
  let matchedAny = false;

  for (const word of words) {
    if (word === "mil") {
      total += (current || 1) * 1000;
      current = 0;
      matchedAny = true;
    } else if (word in CIENTOS) {
      current += CIENTOS[word];
      matchedAny = true;
    } else if (word in DECENAS) {
      current += DECENAS[word];
      matchedAny = true;
    } else if (word in VEINTI) {
      current += VEINTI[word];
      matchedAny = true;
    } else if (word in DIEZ_A_DIECINUEVE) {
      current += DIEZ_A_DIECINUEVE[word];
      matchedAny = true;
    } else if (word in UNIDADES) {
      current += UNIDADES[word];
      matchedAny = true;
    } else {
      // Palabra no numérica presente (p. ej. "un momento", "nueve cajas"):
      // se rechaza toda la transcripción por palabras para no inferir un
      // número de una frase que probablemente no lo es, y así evitar
      // discrepancias de voz falsas (FR-023). El camino de dígitos ("9 cajas")
      // no pasa por aquí y sigue funcionando.
      return null;
    }
  }

  if (!matchedAny) return null;
  return total + current;
}

/**
 * Extrae la cantidad numérica de una transcripción de voz. Prioriza dígitos
 * literales (lo más común cuando el reconocedor ya devuelve números, p. ej.
 * "90"), y si no encuentra ninguno, intenta el parser de palabras en
 * español (p. ej. "noventa"). Soporta un decimal simple con "punto"/"coma"
 * o `.`/`,`.
 */
export function parseVoiceQuantity(transcript: string): number | null {
  const normalized = stripAccents(transcript.toLowerCase().trim());

  // Fast path: ya viene como dígitos (con posible decimal).
  const digitMatch = normalized.match(/-?\d+([.,]\d+)?/);
  if (digitMatch) {
    const value = parseFloat(digitMatch[0].replace(",", "."));
    return Number.isFinite(value) ? value : null;
  }

  // Fallback: número en palabras, con decimal hablado ("punto"/"coma").
  const [enteroTexto, decimalTexto] = normalized.split(/\b(?:punto|coma)\b/);
  const entero = parseSpanishWords(enteroTexto);
  if (entero === null) return null;

  if (decimalTexto) {
    const decimal = parseSpanishWords(decimalTexto);
    if (decimal !== null) {
      return parseFloat(`${entero}.${decimal}`);
    }
  }

  return entero;
}

export interface VoiceMatchResult {
  vozValor: number | null;
  coincide: boolean | null; // null = no se pudo comparar (transcripción no reconocida)
}

/**
 * Cotejo determinístico voz-vs-tablet (FR-022): compara la cantidad
 * transcrita contra la digitada, con una tolerancia pequeña para redondeos
 * de punto flotante. Es la implementación concreta de la "validación doble".
 */
export function matchVoiceToTablet(transcript: string, cantidadTablet: number): VoiceMatchResult {
  const vozValor = parseVoiceQuantity(transcript);
  if (vozValor === null) {
    return { vozValor: null, coincide: null };
  }
  const coincide = Math.abs(vozValor - cantidadTablet) < 0.01;
  return { vozValor, coincide };
}
