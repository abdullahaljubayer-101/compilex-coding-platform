import type { ContentEntry } from "@compilex/shared";
import { useSearchParams } from "react-router";
import { useContentList } from "@/api/content";
import { RolePage } from "@/app/RolePage";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading } from "@/components/Page";
import { Tabs } from "@/components/Tabs";
import { TextLink } from "@/components/TextLink";
import { Panel } from "@/components/ui/panel";
import { cn, count } from "@/lib/utils";
import { ContentBadges } from "./labels";

const kinds = [
  { id: "problems", label: "Problems" },
  { id: "courses", label: "Courses" },
  { id: "tutorials", label: "Tutorials" },
  { id: "changed", label: "Changed or hidden" },
] as const;
type Kind = (typeof kinds)[number]["id"];

const belongsTo: Record<Kind, (entry: ContentEntry) => boolean> = {
  problems: ({ type }) => type === "problem",
  courses: ({ type }) => type === "course" || type === "lesson",
  tutorials: ({ type }) => type === "tutorial",
  changed: ({ isEdited, isHidden, isOutdated }) => isEdited || isHidden || isOutdated,
};

const ContentPage = () => (
  <RolePage
    title="Content"
    role="admin"
    about={(user) =>
      user.isDemo
        ? "Change the texts of problems, courses and tutorials, or hide one. Only you see it, in every role of this demo visit."
        : "Change the texts of problems, courses and tutorials, or hide one. Everyone sees it at once. The original always stays."
    }
  >
    {() => <Content />}
  </RolePage>
);

export default ContentPage;

function Content() {
  const [params, setParams] = useSearchParams();
  const kind = kinds.find(({ id }) => id === params.get("kind"))?.id ?? "problems";
  const { data, error, refetch } = useContentList();
  if (error) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading what="the content" />;
  const entries = data.entries.filter(belongsTo[kind]);
  return (
    <div className="space-y-6">
      <Tabs label="What to look at" tabs={kinds} current={kind} onChoose={(kind) => setParams({ kind })} />
      <p role="status" className="text-sm text-muted-foreground">
        {countOf(kind, entries)}
      </p>
      {entries.length === 0 ? (
        <Panel className="text-center text-muted-foreground">Nothing is changed or hidden. Everything is as it was made.</Panel>
      ) : (
        <Panel className="py-2 sm:px-6 sm:py-2">
          <ul className="divide-y divide-compilex-gray-dark">
            {entries.map((entry) => (
              <li key={`${entry.type}/${entry.slug}`} className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 py-3", kind === "courses" && entry.type === "lesson" && "pl-6")}>
                <TextLink to={`/admin/content/${entry.type}/${entry.slug}`} className="wrap-anywhere no-underline hover:underline">
                  {entry.title}
                </TextLink>
                {kind === "courses" && entry.type === "course" && <span className="text-sm text-muted-foreground">Course</span>}
                <ContentBadges {...entry} />
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}

function countOf(kind: Kind, entries: ContentEntry[]): string {
  const courses = entries.filter(({ type }) => type === "course").length;
  if (kind === "courses") return `${count(courses, "course")} with ${count(entries.length - courses, "lesson")}`;
  if (kind === "changed") return count(entries.length, "page");
  return count(entries.length, kind === "problems" ? "problem" : "tutorial");
}
