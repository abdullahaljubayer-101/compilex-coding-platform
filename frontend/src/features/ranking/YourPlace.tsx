import type { BoardName, BoardRow } from "@compilex/shared";
import { Link } from "react-router";
import { useMe } from "@/api/me";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";

const firstStep: Record<BoardName, string> = {
  all: "You have no XP yet. One easy problem brings 50 XP, and that is enough to pass somebody.",
  month: "You have no XP this month yet. One easy problem brings 50 XP and puts you on this board.",
  improvers: "You have no XP this week yet. One easy problem brings 50 XP and puts you on this board.",
  friends: "You have no XP yet. One easy problem brings the first 50.",
};

/** The own place, or the way to get one. */
export function YourPlace({ name, you, total }: { name: BoardName; you: BoardRow | null; total: number }) {
  const { user } = useMe();
  const isPlaced = you !== null && you.rank !== null;
  return (
    <Panel aria-label="Your place" className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
      <div className="min-w-0 flex-1 basis-64 space-y-1">
        {isPlaced ? (
          <p>
            You are at place <strong className="text-xl text-white">{you.rank}</strong> of {total}, with{" "}
            <strong className="text-white">{you.xp.toLocaleString("en")} XP</strong>.
          </p>
        ) : (
          <p>{firstStep[name]}</p>
        )}
        {user && !user.isPublic && (
          <p className="text-sm text-muted-foreground">
            Your profile is private, so only you see yourself here. <TextLink to="/settings">Change it</TextLink>
          </p>
        )}
      </div>
      <Button asChild variant={isPlaced ? "outline" : "default"}>
        <Link to="/practice?tab=recommended">{isPlaced ? "Solve the next problem" : "Find a problem"}</Link>
      </Button>
    </Panel>
  );
}
