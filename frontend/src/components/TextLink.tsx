import type { ComponentProps } from "react";
import { Link } from "react-router";
import { cn } from "@/lib/utils";

const style =
  "rounded-sm text-left font-medium text-white underline decoration-compilex-red-light underline-offset-4 hover:text-compilex-red-light focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden";

export const TextLink = ({ className, ...props }: ComponentProps<typeof Link>) => (
  <Link className={cn(style, className)} {...props} />
);

/** Looks like a link, but does something on this page. */
export const TextButton = ({ className, ...props }: ComponentProps<"button">) => (
  <button type="button" className={cn(style, className)} {...props} />
);
