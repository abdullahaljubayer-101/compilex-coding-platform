import type { BoardName } from "@compilex/shared";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { messageOf } from "@/api/client";
import { useMe, useSwitchRole } from "@/api/me";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { withNext } from "@/lib/next-path";

const Empty = ({ title, text, children }: { title: string; text: string; children: ReactNode }) => (
  <Panel className="flex flex-col items-center gap-4 py-12 text-center">
    <h2 className="text-lg font-semibold">{title}</h2>
    <p className="max-w-md text-muted-foreground">{text}</p>
    {children}
  </Panel>
);

/** Every empty board says what to do about it. */
export function EmptyBoard({ name, isPageTooHigh }: { name: BoardName; isPageTooHigh: boolean }) {
  if (isPageTooHigh) {
    return (
      <Empty title="Nobody on this page" text="The board is shorter than that.">
        <Button asChild>
          <Link to={name === "all" ? "/leaderboard" : `/leaderboard?board=${name}`}>Go to the first page</Link>
        </Button>
      </Empty>
    );
  }
  if (name === "friends") {
    return (
      <Empty title="You follow nobody yet" text="Press the button with the plus next to somebody on the board of all time. Then you see here who is ahead.">
        <Button asChild>
          <Link to="/leaderboard">Find somebody to follow</Link>
        </Button>
      </Empty>
    );
  }
  return (
    <Empty title="Nobody has points yet" text={`The ${name === "month" ? "month" : "week"} has just started. The first right answer gets the first place.`}>
      <Button asChild>
        <Link to="/practice?tab=recommended">Find a problem</Link>
      </Button>
    </Empty>
  );
}

/** For signed-out visitors and employers, who cannot follow anybody. */
export function FriendsNeedAccount() {
  const { user } = useMe();
  const location = useLocation();
  const switchRole = useSwitchRole();
  if (!user) {
    return (
      <Empty title="This list belongs to an account" text="The demo needs no account. It opens with one click, and follows some people already.">
        <Button asChild>
          <Link to={withNext("/demo", location)}>Try the demo</Link>
        </Button>
      </Empty>
    );
  }
  return (
    <Empty title="Friends are for learners" text="As an employer you have no points, so there is nothing to compare. You can look at everybody on the other boards.">
      {user.isDemo ? (
        <Button aria-disabled={switchRole.isPending} onClick={() => !switchRole.isPending && switchRole.mutate({ role: "learner" })}>
          Go on as a learner
        </Button>
      ) : (
        <Button asChild>
          <Link to="/leaderboard">See the board of all time</Link>
        </Button>
      )}
      {switchRole.error && (
        <p role="alert" className="text-sm text-compilex-red-light">
          {messageOf(switchRole.error)}
        </p>
      )}
    </Empty>
  );
}
