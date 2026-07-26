export type CountStep = "warehouse" | "source" | "catalog" | "quantity" | "review" | "success";

export interface CountRecord {
  id: string;
  warehouseId: string;
  inventoryBaseId: string;
  productId: string;
  quantity: number;
  unit: string;
  referenceStock: number | null;
  anomalyConfirmed: boolean;
}

export interface CountFlowState {
  step: CountStep;
  warehouseId: string | null;
  inventoryBaseId: string | null;
  productId: string | null;
  unit: string | null;
  referenceStock: number | null;
  quantity: string;
  draftId: string | null;
  nextDraftNumber: number;
  anomalyDialogOpen: boolean;
  confirmed: CountRecord[];
}

export type CountFlowAction =
  | { type: "SELECT_WAREHOUSE"; warehouseId: string }
  | { type: "SELECT_SOURCE"; inventoryBaseId: string }
  | {
      type: "SELECT_PRODUCT";
      productId: string;
      unit: string;
      referenceStock: number | null;
    }
  | { type: "SET_QUANTITY"; quantity: string }
  | { type: "REVIEW_QUANTITY" }
  | { type: "CORRECT_QUANTITY" }
  | { type: "REQUEST_SAVE" }
  | { type: "CONFIRM_ANOMALY" }
  | { type: "DISMISS_ANOMALY" }
  | { type: "CANCEL_PRODUCT" }
  | { type: "CONTINUE_COUNTING" }
  | { type: "START_SOURCE_SWITCH" }
  | { type: "RESET_CONTEXT" }
  | { type: "RESET_SESSION" };

const ANOMALY_RATIO = 5;
const QUANTITY_PATTERN = /^\d{0,5}(?:\.\d{0,2})?$/;

export function createInitialCountFlowState(): CountFlowState {
  return {
    step: "warehouse",
    warehouseId: null,
    inventoryBaseId: null,
    productId: null,
    unit: null,
    referenceStock: null,
    quantity: "",
    draftId: null,
    nextDraftNumber: 1,
    anomalyDialogOpen: false,
    confirmed: [],
  };
}

function clearDraft(state: CountFlowState) {
  return {
    ...state,
    productId: null,
    unit: null,
    referenceStock: null,
    quantity: "",
    draftId: null,
    anomalyDialogOpen: false,
  };
}

function validQuantity(quantity: string) {
  if (!quantity || !QUANTITY_PATTERN.test(quantity)) return false;
  const value = Number(quantity);
  return Number.isFinite(value) && value >= 0;
}

export function selectIsAnomaly(state: CountFlowState) {
  if (!validQuantity(state.quantity)) return false;
  if (state.referenceStock === null || state.referenceStock <= 0) return false;
  const quantity = Number(state.quantity);
  return (
    quantity >= state.referenceStock * ANOMALY_RATIO ||
    quantity <= state.referenceStock / ANOMALY_RATIO
  );
}

function saveDraft(state: CountFlowState, anomalyConfirmed: boolean): CountFlowState {
  if (
    state.step !== "review" ||
    !state.draftId ||
    !state.warehouseId ||
    !state.inventoryBaseId ||
    !state.productId ||
    !state.unit ||
    !validQuantity(state.quantity)
  ) {
    return state;
  }
  if (state.confirmed.some((record) => record.id === state.draftId)) {
    return state;
  }

  return {
    ...state,
    step: "success",
    anomalyDialogOpen: false,
    nextDraftNumber: state.nextDraftNumber + 1,
    confirmed: [
      ...state.confirmed,
      {
        id: state.draftId,
        warehouseId: state.warehouseId,
        inventoryBaseId: state.inventoryBaseId,
        productId: state.productId,
        quantity: Number(state.quantity),
        unit: state.unit,
        referenceStock: state.referenceStock,
        anomalyConfirmed,
      },
    ],
  };
}

export function countFlowReducer(
  state: CountFlowState,
  action: CountFlowAction,
): CountFlowState {
  switch (action.type) {
    case "SELECT_WAREHOUSE":
      if (state.step !== "warehouse" || state.warehouseId || !action.warehouseId.trim()) return state;
      return {
        ...state,
        step: "source",
        warehouseId: action.warehouseId,
      };

    case "SELECT_SOURCE":
      if (
        state.step !== "source" ||
        !state.warehouseId ||
        state.inventoryBaseId ||
        !action.inventoryBaseId.trim()
      ) {
        return state;
      }
      return {
        ...state,
        step: "catalog",
        inventoryBaseId: action.inventoryBaseId,
      };

    case "SELECT_PRODUCT":
      if (
        state.step !== "catalog" ||
        !state.inventoryBaseId ||
        state.productId ||
        !action.productId.trim() ||
        !action.unit.trim()
      ) {
        return state;
      }
      return {
        ...state,
        step: "quantity",
        productId: action.productId,
        unit: action.unit,
        referenceStock: action.referenceStock,
        quantity: "",
        draftId: `count-${state.nextDraftNumber}`,
        anomalyDialogOpen: false,
      };

    case "SET_QUANTITY":
      if (state.step !== "quantity" || !QUANTITY_PATTERN.test(action.quantity)) return state;
      return { ...state, quantity: action.quantity };

    case "REVIEW_QUANTITY":
      if (state.step !== "quantity" || !validQuantity(state.quantity)) return state;
      return { ...state, step: "review", anomalyDialogOpen: false };

    case "CORRECT_QUANTITY":
      if (state.step !== "review") return state;
      return { ...state, step: "quantity", anomalyDialogOpen: false };

    case "REQUEST_SAVE":
      if (state.step !== "review") return state;
      if (selectIsAnomaly(state)) {
        return state.anomalyDialogOpen ? state : { ...state, anomalyDialogOpen: true };
      }
      return saveDraft(state, false);

    case "CONFIRM_ANOMALY":
      if (state.step !== "review" || !state.anomalyDialogOpen || !selectIsAnomaly(state)) {
        return state;
      }
      return saveDraft(state, true);

    case "DISMISS_ANOMALY":
      if (state.step !== "review" || !state.anomalyDialogOpen) return state;
      return { ...state, anomalyDialogOpen: false };

    case "CANCEL_PRODUCT":
      if (!["quantity", "review"].includes(state.step)) return state;
      return { ...clearDraft(state), step: "catalog" };

    case "CONTINUE_COUNTING":
      if (state.step !== "success") return state;
      return { ...clearDraft(state), step: "catalog" };

    case "START_SOURCE_SWITCH":
      if (!state.warehouseId || !["catalog", "quantity", "review", "success"].includes(state.step)) {
        return state;
      }
      return {
        ...clearDraft(state),
        step: "source",
        inventoryBaseId: null,
      };

    case "RESET_CONTEXT":
      return {
        ...createInitialCountFlowState(),
        nextDraftNumber: state.nextDraftNumber,
        confirmed: state.confirmed,
      };

    case "RESET_SESSION":
      return createInitialCountFlowState();

    default:
      return state;
  }
}
