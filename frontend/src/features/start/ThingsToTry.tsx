import { ArrowRight, ChevronDown } from "lucide-react";
import { useId } from "react";
import { Link } from "react-router";
import type { SignedInUser } from "@/app/SignedInPage";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useOpenList } from "./closed-list";
import { DemoStory } from "./DemoStory";
import type { Thing } from "./things";

/** The way to the main features, on the first page of each role. It can be closed, and opened again. */
export function ThingsToTry({ user, things }: { user: SignedInUser; things: Thing[] }) {
  const id = useId();
  const { isOpen, toggle } = useOpenList(user);
  return (
    <section aria-labelledby={`${id}-title`} className="overflow-hidden rounded-xl border border-compilex-gray-dark bg-compilex-dark-lighter">
      <div className="flex items-center justify-between gap-4 py-3 pr-3 pl-5">
        <h2 id={`${id}-title`} className="text-lg font-semibold">
          {user.isDemo ? "Things to try" : "First steps"}
        </h2>
        <Button variant="ghost" size="sm" aria-expanded={isOpen} aria-controls={`${id}-list`} onClick={toggle}>
          {isOpen ? "Close the list" : "Open the list"}
          <ChevronDown className={cn("transition-transform motion-reduce:transition-none", isOpen && "rotate-180")} aria-hidden />
        </Button>
      </div>
      <div id={`${id}-list`} hidden={!isOpen}>
        {/* The gaps show the darker ground and look like thin lines. */}
        <ul className="grid gap-px border-t border-compilex-gray-dark bg-compilex-gray-dark sm:grid-cols-2 lg:grid-cols-4">
          {things.map(({ to, title, text }) => (
            <li key={title}>
              <Link
                to={to}
                className="group flex h-full items-start justify-between gap-3 bg-compilex-dark-lighter px-5 py-3.5 transition-colors hover:bg-compilex-gray-dark focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden focus-visible:ring-inset sm:py-4"
              >
                <span className="space-y-1">
                  <span className="block font-medium text-white">{title}</span>
                  <span className="block text-sm text-muted-foreground">{text}</span>
                </span>
                <ArrowRight className="mt-1 size-4 shrink-0 text-compilex-red-light transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
        {user.isDemo && <DemoStory />}
      </div>
    </section>
  );
}
