import type { BoardName, BoardRow } from "@compilex/shared";
import { ArrowDown, ArrowUp, Flame } from "lucide-react";
import { useMe } from "@/api/me";
import { Initials, SampleBadge } from "@/components/PersonBadges";
import { TextLink } from "@/components/TextLink";
import { cn } from "@/lib/utils";
import { FollowButton } from "./FollowButton";

const medals: Record<number, string> = {
  1: "border-amber-300/60 bg-amber-300/15 text-amber-200",
  2: "border-slate-300/60 bg-slate-300/15 text-slate-200",
  3: "border-orange-400/60 bg-orange-400/15 text-orange-200",
};

const head = "px-2.5 py-3 text-left text-sm font-medium text-muted-foreground sm:px-4";
const cell = "px-2.5 py-3 sm:px-4";
/** On a phone these are on the profile only. */
const onlyWide = "hidden sm:table-cell";

export function BoardTable({ name, rows }: { name: BoardName; rows: BoardRow[] }) {
  const { user } = useMe();
  const canFollow = user !== null && user.role !== "employer";
  return (
    <div className="overflow-hidden rounded-xl border border-compilex-gray-dark bg-compilex-dark-lighter">
      <table className="w-full">
        <caption className="sr-only">The learners on this board, the best first</caption>
        <thead className="border-b border-compilex-gray-dark">
          <tr>
            <th scope="col" className={cn(head, "w-14 text-center")}>
              Place
            </th>
            <th scope="col" className={head}>
              Learner
            </th>
            <th scope="col" className={cn(head, onlyWide, "text-right")}>
              Level
            </th>
            <th scope="col" className={cn(head, onlyWide, "text-right")}>
              {name === "improvers" ? "Places won" : "Solved"}
            </th>
            <th scope="col" className={cn(head, onlyWide, "text-right")}>
              Streak
            </th>
            <th scope="col" className={cn(head, "text-right")}>
              XP
            </th>
            {canFollow && (
              <th scope="col" className={cn(head, "w-12 pl-0")}>
                <span className="sr-only">Follow</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-compilex-gray-dark">
          {rows.map((row) => (
            <Row key={row.username} name={name} row={row} canFollow={canFollow} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Row({ name, row, canFollow }: { name: BoardName; row: BoardRow; canFollow: boolean }) {
  const { rank, username, displayName, isSample, isYou, xp, solved, level, streak, climbed } = row;
  return (
    <tr className={isYou ? "bg-compilex-red/10" : undefined}>
      <td className={cn(cell, "text-center")}>
        {rank === null ? (
          <span className="text-muted-foreground">
            <span aria-hidden>-</span>
            <span className="sr-only">None yet</span>
          </span>
        ) : (
          <span className={cn("inline-grid h-8 min-w-8 place-items-center rounded-full border border-transparent px-1.5 text-sm font-semibold", medals[rank])}>
            {rank}
          </span>
        )}
      </td>
      <td className={cn(cell, "w-full max-w-0")}>
        <div className="flex items-center gap-3">
          <Initials name={displayName} className="hidden size-9 text-xs sm:grid" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <TextLink to={`/people/${username}`} className="min-w-0 truncate no-underline hover:underline">
                {displayName}
              </TextLink>
              {isYou && <span className="rounded-full bg-compilex-red-dark px-2 py-0.5 text-xs font-medium text-white">You</span>}
              {isSample && (
                <span className="hidden sm:inline">
                  <SampleBadge />
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm whitespace-nowrap text-muted-foreground sm:hidden">
              {isSample && <SampleBadge />}
              <span>Level {level}</span>
              {name === "improvers" ? <Climb places={climbed} /> : streak > 0 && <Streak days={streak} isShort />}
            </div>
          </div>
        </div>
      </td>
      <td className={cn(cell, onlyWide, "text-right tabular-nums")}>{level}</td>
      <td className={cn(cell, onlyWide, "text-right whitespace-nowrap tabular-nums")}>{name === "improvers" ? <Climb places={climbed} /> : solved}</td>
      <td className={cn(cell, onlyWide, "text-right whitespace-nowrap tabular-nums")}>
        {streak > 0 ? <Streak days={streak} /> : <span className="text-muted-foreground">None</span>}
      </td>
      <td className={cn(cell, "text-right font-semibold whitespace-nowrap tabular-nums")}>{xp.toLocaleString("en")}</td>
      {canFollow && <td className={cn(cell, "py-1 pl-0 text-right")}>{!isYou && <FollowButton person={row} isSmall />}</td>}
    </tr>
  );
}

const Streak = ({ days, isShort = false }: { days: number; isShort?: boolean }) => (
  <span>
    <Flame className="mr-0.5 inline size-4 align-text-bottom text-orange-300" aria-hidden />
    {days} <span className={isShort ? "sr-only" : undefined}>{days === 1 ? "day" : "days"}</span>
    {isShort && <span className="sr-only"> in a row</span>}
  </span>
);

/** Places won or lost on the board of all time. */
function Climb({ places }: { places: number | null }) {
  if (places === null) return <span className="text-emerald-300">New</span>;
  if (places === 0) return <span className="text-muted-foreground">Same place</span>;
  const [Icon, color, word] = places > 0 ? [ArrowUp, "text-emerald-300", "up"] : [ArrowDown, "text-orange-200", "down"];
  return (
    <span className={color}>
      <Icon className="mr-0.5 inline size-4" aria-hidden />
      <span className="sr-only">{word} </span>
      {Math.abs(places)} {Math.abs(places) === 1 ? "place" : "places"}
    </span>
  );
}
