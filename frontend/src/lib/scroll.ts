/** Slides to a part of the page, or jumps there for people who do not want things to move. */
export function scrollSmoothly(element: Element | null, block: ScrollLogicalPosition = "start") {
  const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element?.scrollIntoView({ behavior: isCalm ? "instant" : "smooth", block });
}
