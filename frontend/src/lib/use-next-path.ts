import { useSearchParams } from "react-router";
import { safeNextPath } from "./next-path";

/** Where to go after a sign-in, from the address of the page. */
export function useNextPath(): string {
  const [params] = useSearchParams();
  return safeNextPath(params.get("next"));
}

/** Keeps the wanted page on the way from one sign-in page to another. */
export function useWithNext() {
  const next = useNextPath();
  return (path: string) => (next === "/" ? path : `${path}?next=${encodeURIComponent(next)}`);
}
