import { useEffect } from "react";
import { useLocation } from "react-router";

/** A new page starts at its top, unless the link points to a part of it. */
export function ScrollToTop() {
  const { pathname, hash, key } = useLocation();
  // Clicking a link to a part of the page again goes there again.
  const click = hash && key;
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash, click]);
  return null;
}
