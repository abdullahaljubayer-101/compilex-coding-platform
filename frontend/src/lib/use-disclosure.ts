import { useEffect, useRef, useState } from "react";

/** A menu that opens with a button and closes with Escape, a click outside, or when the page changes. */
export function useDisclosure<Container extends HTMLElement>(currentPage: string) {
  const [openOn, setOpenOn] = useState<string | null>(null);
  const container = useRef<Container>(null);
  const button = useRef<HTMLButtonElement>(null);
  const isOpen = openOn === currentPage;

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

  return { isOpen, container, button, toggle: () => setOpenOn(isOpen ? null : currentPage), close: () => setOpenOn(null) };
}
