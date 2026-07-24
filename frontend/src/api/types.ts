export interface Operario {
  id: number;
  nombre: string;
}

export interface Bodega {
  id: number;
  nombre: string;
}

export interface ProductoResumen {
  id: number;
  nombre: string;
  unidadBase: string;
  frecuencia: number;
}

export interface ProductosPage {
  items: ProductoResumen[];
  nextCursor: number | null;
}

export interface UnidadPermitida {
  unidad: string;
  factorABase: number;
}

export type AlertaTipo =
  | "UNIDAD_INVALIDA"
  | "DISCREPANCIA_VOZ"
  | "ANOMALIA"
  | "DUPLICADO";

export interface Alerta {
  tipo: AlertaTipo;
  mensaje: string;
  bloqueante?: boolean;
  opciones?: string[];
  valorHabitual?: number;
  registroExistente?: { cantidad: number; unidad: string };
  vozValor?: number;
  cantidadTablet?: number;
}

export interface ValidarResponse {
  resumen: string;
  alertas: Alerta[];
  unidadValida: boolean;
  voz: { valor: number | null; coincide: boolean | null };
}

export interface ConfirmarResponse {
  registroId: number;
  cantidadBase: number;
  sesionId: number;
}

export class ApiClientError extends Error {
  code: string;
  status: number;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
