import { boardNames, type BoardName } from "@compilex/shared";
import { useSearchParams } from "react-router";
import { useMe } from "@/api/me";
import { useBoard } from "@/api/leaderboard";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading, Page, PageHeading } from "@/components/Page";
import { Pages } from "@/components/Pages";
import { SampleBadge } from "@/components/PersonBadges";
import { Tabs } from "@/components/Tabs";
import { formatEnd, formatMonthInDhaka } from "@/lib/dates";
import { BoardTable } from "./BoardTable";
import { EmptyBoard, FriendsNeedAccount } from "./EmptyBoard";
import { HowItWorks } from "./HowItWorks";
import { YourPlace } from "./YourPlace";

const labels: Record<BoardName, string> = { all: "All time", month: "Monthly", friends: "Friends", improvers: "Weekly improvers" };

export default function LeaderboardPage() {
  // In the address, so a reload, the back button and a shared link keep it.
  const [params, setParams] = useSearchParams();
  const name = boardNames.find((known) => known === params.get("board")) ?? "all";
  const addressOf = (board: BoardName, page = 1) => {
    const next = new URLSearchParams({ ...(board !== "all" && { board }), ...(page > 1 && { page: String(page) }) });
    return next.size > 0 ? `?${next}` : "/leaderboard";
  };

  return (
    <Page title="Leaderboard">
      <div className="mx-auto max-w-5xl space-y-6">
        <PageHeading title="Leaderboard">Solve problems, collect XP and see where you stand. Everybody starts at zero.</PageHeading>
        <Tabs
          label="Which board"
          tabs={boardNames.map((id) => ({ id, label: labels[id] }))}
          current={name}
          onChoose={(id) => setParams(id === "all" ? {} : { board: id }, { preventScrollReset: true })}
        />
        <Board name={name} page={readPage(params.get("page"))} addressOf={(page) => addressOf(name, page)} />
        <HowItWorks />
      </div>
    </Page>
  );
}

function readPage(text: string | null): number {
  const page = Number(text);
  return Number.isInteger(page) && page >= 1 && page <= 10_000 ? page : 1;
}

function Board({ name, page, addressOf }: { name: BoardName; page: number; addressOf: (page: number) => string }) {
  const { me, user, error: meError, retry } = useMe();
  // Only people who can follow somebody have friends here.
  const isAllowed = name !== "friends" || (user !== null && user.role !== "employer");
  const { data, error, refetch } = useBoard(name, page, me !== undefined && isAllowed);

  if (meError && !me) return <LoadFailed error={meError} onRetry={() => void retry()} />;
  if (me && !isAllowed) return <FriendsNeedAccount />;
  if (error && !data) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading what="the leaderboard" />;

  const { rows, you, total, pageSize, startsAt, endsAt } = data;
  const isAlone = name === "friends" && rows.every(({ isYou }) => isYou);
  return (
    <div className="space-y-6">
      <p className="text-muted-foreground">{describeBoard(name, startsAt, endsAt)}</p>
      {user?.role === "learner" && <YourPlace name={name} you={you} total={total} />}
      {rows.length === 0 || isAlone ? (
        <EmptyBoard name={name} isPageTooHigh={page > 1} />
      ) : (
        <>
          <BoardTable name={name} rows={rows} />
          <Pages page={page} count={Math.ceil(total / pageSize)} addressOf={addressOf} />
        </>
      )}
      <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <SampleBadge />
        {user && !user.isDemo
          ? "These people are made up, so that there is always somebody to pass. All others are real."
          : user
            ? "These people are made up. In the demo, nobody sees you, and you see no real people."
            : "These people are made up. Real learners are only shown to people with an account."}
      </p>
    </div>
  );
}

function describeBoard(name: BoardName, startsAt: string | null, endsAt: string | null): string {
  switch (name) {
    case "all":
      return "All points since the beginning.";
    case "month":
      return `Points in ${formatMonthInDhaka(startsAt!)}. It ends on ${formatEnd(endsAt!)}, and the next one starts at zero.`;
    case "friends":
      return "You and the people whom you follow, with all points. Only you see this list.";
    case "improvers":
      return `Points of this week, and the places won on the board of all time since Monday. This week ends on ${formatEnd(endsAt!)}.`;
  }
}
