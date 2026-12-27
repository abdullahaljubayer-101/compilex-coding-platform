import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** The box that holds one topic of a page. */
export const Panel = ({ className, ...props }: ComponentProps<"section">) => (
  <section
    className={cn("rounded-xl border border-compilex-gray-dark bg-compilex-dark-lighter p-5 sm:p-8", className)}
    {...props}
  />
);
