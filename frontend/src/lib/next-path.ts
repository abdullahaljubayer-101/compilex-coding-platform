/**
 * The page to open after a sign-in. It comes from the address bar, so anyone could write a link with it.
 * Only a path on our own site is accepted, never an address of another one.
 */
export function safeNextPath(next: string | null, fallback = "/"): string {
  if (!next?.startsWith("/")) return fallback;
  const base = "https://compilex.invalid";
  const url = URL.parse(next, base);
  if (url?.origin !== base) return fallback;
  return url.pathname + url.search + url.hash;
}

/** Adds the current page to a link, so the person comes back to it. */
export function withNext(path: string, { pathname, search }: { pathname: string; search: string }): string {
  const current = pathname + search;
  return current === "/" ? path : `${path}?next=${encodeURIComponent(current)}`;
}
