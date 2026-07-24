import { createContext, useContext, useReducer, type Dispatch } from "react";
import type { Bodega, Operario, ProductoResumen } from "../api/types";

export type Step = "pin" | "warehouse" | "product" | "quantity" | "unit" | "confirm";

export interface SessionState {
  step: Step;
  token: string | null;
  operario: Operario | null;
  bodega: Bodega | null;
  producto: (ProductoResumen & { unidadBase: string }) | null;
  cantidad: string;
  vozTranscript: string | null;
  unidad: string | null;
  /** IDs de productos ya contados en la sesión de esta bodega (incluye los de otras tablets, FR-017). */
  contadosIds: number[];
}

export const initialSessionState: SessionState = {
  step: "pin",
  token: null,
  operario: null,
  bodega: null,
  producto: null,
  cantidad: "",
  vozTranscript: null,
  unidad: null,
  contadosIds: [],
};

export type SessionAction =
  | { type: "LOGIN_SUCCESS"; token: string; operario: Operario }
  | { type: "SELECT_BODEGA"; bodega: Bodega }
  | { type: "SELECT_PRODUCTO"; producto: ProductoResumen & { unidadBase: string } }
  | { type: "SET_CANTIDAD"; cantidad: string }
  | { type: "SET_VOZ_TRANSCRIPT"; transcript: string | null }
  | { type: "GO_TO_UNIT" }
  | { type: "SELECT_UNIDAD"; unidad: string }
  | { type: "GO_TO_PRODUCT" } // volver a elegir producto (tras confirmar o al corregir)
  | { type: "BACK_TO_QUANTITY" }
  | { type: "GO_BACK" } // navegación atrás según el paso actual
  | { type: "SET_CONTADOS"; ids: number[] } // estado inicial de la sesión al unirse (FR-016)
  | { type: "ADD_CONTADO"; id: number } // otro operario/tablet registró un producto (FR-017)
  | { type: "LOGOUT" };

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case "LOGIN_SUCCESS":
      return { ...state, token: action.token, operario: action.operario, step: "warehouse" };
    case "SELECT_BODEGA":
      // Nueva bodega = nueva sesión de conteo: se reinicia la lista de contados.
      return { ...state, bodega: action.bodega, contadosIds: [], step: "product" };
    case "SELECT_PRODUCTO":
      return {
        ...state,
        producto: action.producto,
        cantidad: "",
        vozTranscript: null,
        unidad: null,
        step: "quantity",
      };
    case "SET_CANTIDAD":
      return { ...state, cantidad: action.cantidad };
    case "SET_VOZ_TRANSCRIPT":
      return { ...state, vozTranscript: action.transcript };
    case "GO_TO_UNIT":
      return { ...state, step: "unit" };
    case "SELECT_UNIDAD":
      return { ...state, unidad: action.unidad, step: "confirm" };
    case "GO_TO_PRODUCT":
      return {
        ...state,
        producto: null,
        cantidad: "",
        vozTranscript: null,
        unidad: null,
        step: "product",
      };
    case "BACK_TO_QUANTITY":
      // Se limpia la transcripción de voz: pertenecía a la cantidad anterior.
      // Si el operario corrige la cantidad sin volver a hablar, no debe
      // dispararse una discrepancia falsa contra el transcript viejo (FR-023).
      return { ...state, unidad: null, vozTranscript: null, step: "quantity" };
    case "GO_BACK":
      switch (state.step) {
        case "product":
          return { ...state, bodega: null, contadosIds: [], step: "warehouse" };
        case "quantity":
          return {
            ...state,
            producto: null,
            cantidad: "",
            vozTranscript: null,
            unidad: null,
            step: "product",
          };
        case "unit":
          return { ...state, unidad: null, step: "quantity" };
        default:
          return state;
      }
    case "SET_CONTADOS":
      return { ...state, contadosIds: action.ids };
    case "ADD_CONTADO":
      return state.contadosIds.includes(action.id)
        ? state
        : { ...state, contadosIds: [...state.contadosIds, action.id] };
    case "LOGOUT":
      return initialSessionState;
    default:
      return state;
  }
}

export const SessionContext = createContext<
  { state: SessionState; dispatch: Dispatch<SessionAction> } | null
>(null);

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession debe usarse dentro de SessionProvider");
  return ctx;
}

export function useSessionReducer() {
  return useReducer(sessionReducer, initialSessionState);
}
