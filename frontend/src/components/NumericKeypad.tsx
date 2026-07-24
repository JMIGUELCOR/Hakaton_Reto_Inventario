interface NumericKeypadProps {
  value: string;
  onChange: (value: string) => void;
  allowDecimal?: boolean;
  maxLength?: number;
}

/** Teclado numérico grande (Principio III: entrada solo por botones grandes, nunca texto libre). */
export function NumericKeypad({ value, onChange, allowDecimal = false, maxLength }: NumericKeypadProps) {
  function press(key: string) {
    if (maxLength && value.replace(".", "").length >= maxLength && key !== "borrar") return;
    if (key === "borrar") {
      onChange(value.slice(0, -1));
      return;
    }
    if (key === "." && (!allowDecimal || value.includes("."))) return;
    onChange(value + key);
  }

  const keys = allowDecimal
    ? ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "borrar"]
    : ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "borrar"];

  return (
    <div className="keypad-grid">
      {keys.map((k, i) =>
        k === "" ? (
          <span key={i} />
        ) : (
          <button
            key={i}
            type="button"
            className="keypad-key"
            onClick={() => press(k)}
            aria-label={k === "borrar" ? "Borrar" : k}
          >
            {k === "borrar" ? "⌫" : k}
          </button>
        ),
      )}
    </div>
  );
}
