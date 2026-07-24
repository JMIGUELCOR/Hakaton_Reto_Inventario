export interface ProductoRow {
  id: number;
  bodega_id: number;
  nr_articulo: string | null;
  nombre: string;
  nombre_original: string | null;
  codigo_barras: string | null;
  identidad: string;
  frecuencia: number;
  unidad_base: string;
}

export interface UnidadPorProductoRow {
  id: number;
  producto_id: number;
  unidad: string;
  factor_a_base: number;
}

export interface HistoricoExistenciasRow {
  id: number;
  producto_id: number;
  valor_habitual: number;
  muestras: number;
  origen: string;
}

export interface OperarioRow {
  id: number;
  nombre: string;
  pin_hash: string;
}

export interface SesionConteoRow {
  id: number;
  bodega_id: number;
  estado: "activa" | "cerrada";
  iniciada_en: string;
}

export type AlertaTipo = "UNIDAD_INVALIDA" | "DISCREPANCIA_VOZ" | "ANOMALIA" | "DUPLICADO";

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

export interface RegistroConteoRow {
  id: number;
  sesion_id: number;
  bodega_id: number;
  producto_id: number;
  operario_id: number;
  cantidad: number;
  unidad: string;
  cantidad_base: number;
  voz_valor: number | null;
  voz_coincidio: number | null;
  creado_en: string;
}
