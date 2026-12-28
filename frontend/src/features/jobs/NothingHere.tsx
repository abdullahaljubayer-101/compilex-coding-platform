import type { ReactNode } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";

/** For an address that leads nowhere, or not any more. */
export const NothingHere = ({ title, text, to, label }: { title: string; text: ReactNode; to: string; label: string }) => (
  <div className="space-y-4 py-16 text-center">
    <h1 className="text-3xl font-bold text-balance">{title}</h1>
    <p className="text-muted-foreground">{text}</p>
    <Button asChild>
      <Link to={to}>{label}</Link>
    </Button>
  </div>
);
