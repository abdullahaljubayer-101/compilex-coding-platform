import { worldSchema, type Numbers, type WorldNumbers } from "@compilex/shared";
import type { ReactNode } from "react";
import { useSearchParams } from "react-router";
import { useNumbers } from "@/api/admin";
import { RolePage } from "@/app/RolePage";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading } from "@/components/Page";
import { Tabs } from "@/components/Tabs";
import { TextLink } from "@/components/TextLink";
import { Panel } from "@/components/ui/panel";
import { adminThings } from "@/features/start/things";
import { ThingsToTry } from "@/features/start/ThingsToTry";
import { count } from "@/lib/utils";
import { AnswersChart } from "./AnswersChart";
import { FreeLimitsPanel } from "./FreeLimitsPanel";
import { worlds } from "./worlds";

const NumbersPage = () => (
  <RolePage
    title="Numbers"
    role="admin"
    about={(user) =>
      user.isDemo
        ? "How many people, answers and jobs there are. These numbers count the sample world and your own demo visit. Nothing real is in them."
        : "How many people, answers and jobs there are, and what is left of the free limits."
    }
  >
    {(user) => (
      <div className="space-y-10">
        <ThingsToTry user={user} things={adminThings} />
        <Loaded />
      </div>
    )}
  </RolePage>
);

export default NumbersPage;

function Loaded() {
  const { data, error, refetch } = useNumbers();
  if (error) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading what="the numbers" />;
  return <NumbersOfWorlds {...data} />;
}

function NumbersOfWorlds({ real, sample, limits }: Numbers) {
  const [params, setParams] = useSearchParams();
  const world = real ? (worldSchema.safeParse(params.get("world")).data ?? "real") : "sample";
  return (
    <div className="space-y-10">
      {real && <Tabs label="Real or made up" tabs={worlds} current={world} onChoose={(world) => setParams({ world })} />}
      <World numbers={world === "real" && real ? real : sample} world={world} />
      {limits && <FreeLimitsPanel limits={limits} />}
    </div>
  );
}

function World({ numbers: { people, answers, lessonsPassed, jobs }, world }: { numbers: WorldNumbers; world: string }) {
  const everyone = people.learners + people.employers + people.admins;
  return (
    <div className="space-y-4">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="People" value={everyone} link={<TextLink to="/admin/users">See the people</TextLink>}>
          {count(people.learners, "learner")}, {count(people.employers, "employer")}, {count(people.admins, "admin")}. {people.joinedLately} joined in the last 7 days, and {people.suspended}{" "}
          {people.suspended === 1 ? "is" : "are"} suspended.
        </Tile>
        <Tile label="Answers to problems" value={answers.total} link={<TextLink to="/admin/content">See the content</TextLink>}>
          {answers.accepted.toLocaleString("en")} of them are right. The same code of a person counts once.
        </Tile>
        <Tile label="Passed lessons" value={lessonsPassed} link={<TextLink to="/admin/content?kind=courses">See the courses</TextLink>}>
          Each lesson counts once for a person.
        </Tile>
        <Tile label="Open jobs" value={jobs.open} link={<TextLink to="/admin/approvals">See what waits</TextLink>}>
          {count(jobs.applications, "application")}. Waiting for a yes: {count(jobs.companiesWaiting, "company", "companies")} and {count(jobs.waiting, "job")}.
        </Tile>
      </ul>
      <Panel className="sm:p-6">
        <AnswersChart key={world} days={answers.days} />
      </Panel>
    </div>
  );
}

const Tile = ({ label, value, link, children }: { label: string; value: number; link: ReactNode; children: ReactNode }) => (
  <li className="flex flex-col gap-2 rounded-xl border border-compilex-gray-dark bg-compilex-dark-lighter p-5">
    <p className="text-sm text-muted-foreground">{label}</p>
    <p className="text-3xl font-semibold">{value.toLocaleString("en")}</p>
    <p className="flex-1 text-sm text-muted-foreground">{children}</p>
    <p className="text-sm">{link}</p>
  </li>
);
