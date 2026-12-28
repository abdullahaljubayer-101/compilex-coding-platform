import { categories, categoryNames, categorySchema, difficulties, difficultyNames, difficultySchema, type ProblemList, type ProblemSummary } from "@compilex/shared";
import { ArrowUp, Search } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { NavigationType, useLocation, useNavigationType, useSearchParams } from "react-router";
import { useMe } from "@/api/me";
import { useProblems } from "@/api/practice";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading, Page, PageHeading } from "@/components/Page";
import { SampleBadge } from "@/components/PersonBadges";
import { TextButton, TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { withNext } from "@/lib/next-path";
import { scrollSmoothly } from "@/lib/scroll";
import { cn } from "@/lib/utils";
import { ProblemCard } from "./ProblemCard";
import { Progress } from "./Progress";
import { WeeklyChallenge } from "./WeeklyChallenge";

export default function PracticePage() {
  const { data, error, refetch } = useProblems();
  return (
    <Page title="Practice">
      <div className="mx-auto max-w-7xl">
        <PageHeading title="Practice">
          Solve small problems from real work. Your code runs on tests, and some of them stay hidden.
        </PageHeading>
        {!data && !error && <Loading what="the problems" />}
        {!data && error && <LoadFailed error={error} onRetry={() => void refetch()} />}
        {data && (
          <>
            <div className="mb-12 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <WeeklyChallenge challenge={data.weekly} />
              <Progress progress={data.progress} total={data.problems.length} />
            </div>
            <Problems list={data} />
          </>
        )}
      </div>
    </Page>
  );
}

const tabs = [
  { id: "all", label: "All" },
  { id: "recommended", label: "Recommended" },
  { id: "completed", label: "Completed" },
  { id: "bookmarked", label: "Bookmarked" },
] as const;
type Tab = (typeof tabs)[number]["id"];

function choose({ problems, recommended }: ProblemList, tab: Tab): ProblemSummary[] {
  switch (tab) {
    case "all":
      return problems;
    case "recommended":
      return recommended.flatMap((slug) => problems.find((problem) => problem.slug === slug) ?? []);
    case "completed":
      return problems.filter(({ state }) => state === "solved");
    case "bookmarked":
      return problems.filter(({ isBookmarked }) => isBookmarked);
  }
}

const select =
  "h-11 min-w-0 rounded-md border border-compilex-gray-light bg-compilex-dark-lighter px-3 text-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden md:text-sm";

function Problems({ list }: { list: ProblemList }) {
  // Everything lives in the address, so a reload, the back button and a shared link keep it.
  const [params, setParams] = useSearchParams();
  const tab = tabs.find(({ id }) => id === params.get("tab"))?.id ?? "all";
  const difficulty = difficultySchema.safeParse(params.get("difficulty")).data;
  const category = categorySchema.safeParse(params.get("category")).data;

  // The address follows a moment later, which is too late for a field in which somebody types quickly.
  const [search, setSearch] = useState(params.get("search") ?? "");
  const { key } = useLocation();
  const isOwnChange = useNavigationType() === NavigationType.Replace;
  const [seenKey, setSeenKey] = useState(key);
  if (key !== seenKey) {
    setSeenKey(key);
    if (!isOwnChange) setSearch(params.get("search") ?? "");
  }

  function change(name: string, value: string) {
    // The newest address, also when two changes come faster than the page can follow.
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(name, value);
    else next.delete(name);
    // Going back should leave the page and not take back single letters.
    setParams(next, { replace: true, preventScrollReset: true });
  }

  function clear() {
    setSearch("");
    setParams(tab === "all" ? {} : { tab }, { replace: true, preventScrollReset: true });
  }

  const heading = useRef<HTMLHeadingElement>(null);
  function goToSearch() {
    heading.current?.focus({ preventScroll: true });
    scrollSmoothly(heading.current);
  }

  const inTab = choose(list, tab);
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const found = inTab.filter((problem) => {
    const text = `${problem.title} ${problem.summary} ${categoryNames[problem.category]}`.toLowerCase();
    return (
      (!difficulty || problem.difficulty === difficulty) &&
      (!category || problem.category === category) &&
      words.every((word) => text.includes(word))
    );
  });

  return (
    <section aria-labelledby="problems" className="space-y-6">
      <h2 ref={heading} tabIndex={-1} id="problems" className="scroll-mt-24 text-2xl font-bold outline-hidden">
        Problems
      </h2>
      <div role="group" aria-label="Which problems" className="grid grid-cols-2 gap-1 rounded-lg border border-compilex-gray-light p-1 sm:inline-flex">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === tab}
            onClick={() => change("tab", id === "all" ? "" : id)}
            className={cn(
              "rounded-md px-4 py-2 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
              id === tab ? "bg-compilex-red-dark text-white" : "text-gray-300 hover:text-white",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <form role="search" onSubmit={(event) => event.preventDefault()} className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_auto_auto]">
        <div className="relative col-span-2 sm:col-span-1">
          <Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            aria-label="Search the problems"
            placeholder="Search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              change("search", event.target.value);
            }}
            className="h-11 bg-compilex-dark-lighter pl-9"
          />
        </div>
        <select aria-label="Difficulty" value={difficulty ?? ""} onChange={(event) => change("difficulty", event.target.value)} className={select}>
          <option value="">Every difficulty</option>
          {difficulties.map((value) => (
            <option key={value} value={value}>
              {difficultyNames[value]}
            </option>
          ))}
        </select>
        <select aria-label="Category" value={category ?? ""} onChange={(event) => change("category", event.target.value)} className={select}>
          <option value="">Every category</option>
          {categories.map((value) => (
            <option key={value} value={value}>
              {categoryNames[value]}
            </option>
          ))}
        </select>
      </form>

      <div className="space-y-2 text-sm text-muted-foreground">
        <p role="status">{found.length === 1 ? "1 problem" : `${found.length} problems`}</p>
        {tab === "recommended" && (
          <p>Problems that you have not solved yet, from the categories where you solved the fewest, the easy ones first.</p>
        )}
        <p className="hidden flex-wrap items-center gap-2 sm:flex">
          <SampleBadge /> Sample people are part of the number of people who solved a problem.
        </p>
      </div>

      {found.length > 0 ? (
        <>
          <ul className="grid gap-3 sm:gap-4 md:grid-cols-2">
            {found.map((problem) => (
              <ProblemCard key={problem.slug} problem={problem} />
            ))}
          </ul>
          {found.length > 8 && (
            <Button variant="outline" className="w-full md:hidden" onClick={goToSearch}>
              <ArrowUp aria-hidden /> Back to the search
            </Button>
          )}
        </>
      ) : (
        <Panel className="py-12 text-center">
          {inTab.length > 0 ? (
            <Empty title="Nothing fits this search">
              <TextButton onClick={clear}>Clear the search and the filters</TextButton>
            </Empty>
          ) : (
            <EmptyTab tab={tab} />
          )}
        </Panel>
      )}
    </section>
  );
}

const Empty = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="mx-auto max-w-md space-y-2">
    <h3 className="text-lg font-semibold">{title}</h3>
    <div className="text-muted-foreground">{children}</div>
  </div>
);

function EmptyTab({ tab }: { tab: Tab }) {
  const { user } = useMe();
  const location = useLocation();
  if (!user) {
    return (
      <Empty title="This list belongs to an account">
        <TextLink to={withNext("/demo", location)}>Try the demo</TextLink>. It needs no account and has some problems in it already.
      </Empty>
    );
  }
  if (tab === "recommended") return <Empty title="You have solved everything">There are no problems left to recommend. Well done!</Empty>;
  if (tab === "completed") return <Empty title="Nothing solved yet">Submit a right answer, and the problem appears here.</Empty>;
  return <Empty title="No bookmarks yet">Press the bookmark next to a problem to find it here again.</Empty>;
}
