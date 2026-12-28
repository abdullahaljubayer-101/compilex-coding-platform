import { useState } from "react";

/** For something that opens in the place of its button. When it closes, the keyboard is back on the button. */
export function useInPlace() {
  const [state, setState] = useState<"untouched" | "open" | "closed">("untouched");
  const open = () => setState("open");
  return {
    isOpen: state === "open",
    close: () => setState("closed"),
    /** For the button. */
    button: { onClick: open, autoFocus: state === "closed" },
  };
}
