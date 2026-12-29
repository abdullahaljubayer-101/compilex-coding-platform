import { useEffect, useRef, useState } from "react";

/** A menu that opens with a button and closes with Escape, a click outside, or a link. Each visit of a page has its own key. */
export function useDisclosure<Container extends HTMLElement>(visit: string) {
  const [openOn, setOpenOn] = useState<string | null>(null);
  const container = useRef<Container>(null);
  const button = useRef<HTMLButtonElement>(null);
  const isOpen = openOn === visit;

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = ({ target }: PointerEvent) => {
      if (!container.current?.contains(target as Node)) setOpenOn(null);
    };
    const onKeyDown = ({ key }: KeyboardEvent) => {
      if (key !== "Escape") return;
      setOpenOn(null);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  return { isOpen, container, button, toggle: () => setOpenOn(isOpen ? null : visit), close: () => setOpenOn(null) };
}
