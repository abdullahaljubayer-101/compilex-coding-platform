import { Play } from "lucide-react";
import type { ReactNode, Ref } from "react";
import { Link, useLocation } from "react-router";
import { useMe } from "@/api/me";
import { Button, type ButtonProps } from "@/components/ui/button";
import { withNext } from "@/lib/next-path";
import { useRunsLeft } from "./use-run";

/** Buttons for people who may run code. Everyone else gets the way to the demo, which needs no account. */
export function RunActions({ children, ref }: { children: ReactNode; ref?: Ref<HTMLAnchorElement> }) {
  const { me, user } = useMe();
  const location = useLocation();
  const runsLeft = useRunsLeft();

  if (!me) return <div className="h-10" />;
  if (!user) {
    const isHalfSignedIn = me.state === "second_step";
    return (
      <div className="space-y-3 rounded-md border border-compilex-gray-light bg-compilex-gray-dark/60 p-4">
        <p className="text-sm leading-6">
          {isHalfSignedIn
            ? "Finish the sign-in to run your code. The code stays here."
            : "Running code is free and needs no account: the demo opens with one click. Your code stays here."}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link ref={ref} to={withNext(isHalfSignedIn ? "/second-step" : "/demo", location)}>
              {isHalfSignedIn ? "Finish the sign-in" : "Try the demo"}
            </Link>
          </Button>
          {!isHalfSignedIn && (
            <Button asChild variant="outline">
              <Link to={withNext("/sign-in", location)}>Sign in</Link>
            </Button>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {children}
      {runsLeft !== undefined && (
        <p className="text-sm text-muted-foreground">
          {runsLeft === 1 ? "1 run left today" : `${runsLeft} runs left today`}
          {runsLeft > 0 && ", fewer if they take long"}
        </p>
      )}
    </div>
  );
}

/** Stays reachable with the keyboard while the code runs, so the focus does not jump away. */
export function RunButton({ isBusy, onClick, children, ...props }: Omit<ButtonProps, "onClick"> & { isBusy: boolean; onClick: () => void }) {
  return (
    <Button aria-disabled={isBusy} onClick={() => !isBusy && onClick()} className="aria-disabled:opacity-50" {...props}>
      <Play aria-hidden /> {children}
    </Button>
  );
}
