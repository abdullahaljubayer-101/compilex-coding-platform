import type { CourseSummary, Learning, TutorialSummary } from "@compilex/shared";
import type { ReactNode } from "react";
import { useLocation, useSearchParams } from "react-router";
import { useLearning } from "@/api/learning";
import { useMe } from "@/api/me";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading, Page, PageHeading } from "@/components/Page";
import { SampleBadge } from "@/components/PersonBadges";
import { Tabs } from "@/components/Tabs";
import { TextButton, TextLink } from "@/components/TextLink";
import { Panel } from "@/components/ui/panel";
import { withNext } from "@/lib/next-path";
import { Continue } from "./Continue";
import { CourseCard } from "./CourseCard";
import { PathCard } from "./PathCard";
import { TutorialCard } from "./TutorialCard";

export default function LearnPage() {
  const { data, error, refetch } = useLearning();
  return (
    <Page title="Learn">
      <div className="mx-auto max-w-7xl">
        <PageHeading title="Learn">Short lessons in simple English. Every example is tested, and each lesson ends with a small quiz.</PageHeading>
        {!data && !error && <Loading what="the courses" />}
        {!data && error && <LoadFailed error={error} onRetry={() => void refetch()} />}
        {data && (
          <>
            <Continue learning={data} />
            <Library learning={data} />
          </>
        )}
      </div>
    </Page>
  );
}

const tabs = [
  { id: "paths", label: "Paths" },
  { id: "courses", label: "Courses" },
  { id: "tutorials", label: "Tutorials" },
  { id: "saved", label: "Saved" },
] as const;
type Tab = (typeof tabs)[number]["id"];

/** The tab lives in the address, so a reload, the back button and a shared link keep it. */
function Library({ learning }: { learning: Learning }) {
  const [params, setParams] = useSearchParams();
  const tab = tabs.find(({ id }) => id === params.get("tab"))?.id ?? "paths";
  const open = (id: Tab) => setParams(id === "paths" ? {} : { tab: id }, { replace: true, preventScrollReset: true });
  const { paths, courses, tutorials } = learning;

  return (
    <section aria-labelledby="library" className="space-y-6">
      <h2 id="library" className="text-2xl font-bold">
        {tabs.find(({ id }) => id === tab)!.label}
      </h2>
      <Tabs label="What to learn" tabs={tabs} current={tab} onChoose={open} />
      {tab === "paths" && (
        <>
          <Note>A path is a row of courses in a good order. You can also take each course alone.</Note>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {paths.map((path) => (
              <PathCard key={path.slug} path={path} courses={courses} />
            ))}
          </ul>
        </>
      )}
      {tab === "courses" && (
        <>
          <Note>
            {courses.length} courses with {courses.reduce((sum, { lessons }) => sum + lessons, 0)} lessons. You can take them in any order.{" "}
            <span className="inline-flex flex-wrap items-center gap-2">
              <SampleBadge /> Sample people are part of the number of learners.
            </span>
          </Note>
          <Courses courses={courses} />
        </>
      )}
      {tab === "tutorials" && (
        <>
          <Note>In a tutorial, you build something on your own computer, step by step. Each one was followed and tested as it is written here.</Note>
          <Tutorials tutorials={tutorials} />
        </>
      )}
      {tab === "saved" && (
        <Saved
          courses={courses.filter(({ isSaved }) => isSaved)}
          tutorials={tutorials.filter(({ isSaved }) => isSaved)}
          onBrowse={() => open("courses")}
        />
      )}
    </section>
  );
}

const Note = ({ children }: { children: ReactNode }) => <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{children}</p>;

const Courses = ({ courses }: { courses: CourseSummary[] }) => (
  <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
    {courses.map((course) => (
      <CourseCard key={course.slug} course={course} />
    ))}
  </ul>
);

const Tutorials = ({ tutorials }: { tutorials: TutorialSummary[] }) => (
  <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
    {tutorials.map((tutorial) => (
      <TutorialCard key={tutorial.slug} tutorial={tutorial} />
    ))}
  </ul>
);

/** Everything that the reader has marked, on one page. */
function Saved({ courses, tutorials, onBrowse }: { courses: CourseSummary[]; tutorials: TutorialSummary[]; onBrowse: () => void }) {
  const { user } = useMe();
  const location = useLocation();
  if (courses.length + tutorials.length > 0) {
    return (
      <>
        {courses.length > 0 && <Courses courses={courses} />}
        {tutorials.length > 0 && <Tutorials tutorials={tutorials} />}
      </>
    );
  }
  return (
    <Panel className="py-12 text-center">
      <div className="mx-auto max-w-md space-y-2 text-muted-foreground">
        <h3 className="text-lg font-semibold text-white">{user ? "Nothing saved yet" : "This list belongs to an account"}</h3>
        {user ? (
          <p>
            Press the bookmark on a course or a tutorial to find it here again. <TextButton onClick={onBrowse}>See all courses</TextButton>
          </p>
        ) : (
          <p>
            <TextLink to={withNext("/demo", location)}>Try the demo</TextLink>. It needs no account and has something saved in it already.
          </p>
        )}
      </div>
    </Panel>
  );
}
