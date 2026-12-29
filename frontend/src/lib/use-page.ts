import { useSearchParams } from "react-router";

/** The page of a list lives in the address, so the back button and a reload keep it. */
export function usePage() {
  const [params] = useSearchParams();
  return {
    page: Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1),
    /** The same address with another page. */
    addressOf: (page: number) => {
      const next = new URLSearchParams(params);
      next.set("page", String(page));
      return `?${next}`;
    },
  };
}
