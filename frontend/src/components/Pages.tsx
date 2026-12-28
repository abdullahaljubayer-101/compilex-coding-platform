import { Link } from "react-router";
import { Button } from "@/components/ui/button";

/** Links to the page before and the page after. Nothing when there is only one page. */
export function Pages({ page, count, addressOf }: { page: number; count: number; addressOf: (page: number) => string }) {
  if (count <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-4 text-sm">
      <PageButton to={addressOf(page - 1)} isOff={page <= 1} label="Previous" />
      <span className="text-muted-foreground">
        Page {page} of {count}
      </span>
      <PageButton to={addressOf(page + 1)} isOff={page >= count} label="Next" />
    </nav>
  );
}

function PageButton({ to, isOff, label }: { to: string; isOff: boolean; label: string }) {
  if (isOff) {
    return (
      <Button variant="outline" disabled>
        {label}
      </Button>
    );
  }
  return (
    <Button asChild variant="outline">
      <Link to={to}>{label}</Link>
    </Button>
  );
}
