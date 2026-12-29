import { auditTopics, worldSchema, type AuditAction, type AuditLog, type AuditTopic } from "@compilex/shared";
import { useSearchParams } from "react-router";
import { useAuditLog } from "@/api/admin";
import { RolePage } from "@/app/RolePage";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading } from "@/components/Page";
import { Pages } from "@/components/Pages";
import { SampleBadge } from "@/components/PersonBadges";
import { Tabs } from "@/components/Tabs";
import { TextLink } from "@/components/TextLink";
import { Panel } from "@/components/ui/panel";
import { formatMoment } from "@/lib/dates";
import { usePage } from "@/lib/use-page";
import { count } from "@/lib/utils";
import { worlds } from "./worlds";

const AuditPage = () => (
  <RolePage
    title="Audit log"
    role="admin"
    about={(user) =>
      user.isDemo
        ? "What admins have changed, and which CVs they have opened. These entries are made up or your own. Nobody can change or delete one."
        : "What admins have changed, and which CVs they have opened. Nobody can change or delete an entry."
    }
  >
    {({ isDemo }) => <Log isDemo={isDemo} />}
  </RolePage>
);

export default AuditPage;

const topicNames: Record<AuditTopic, string> = { all: "All", people: "People", jobs: "Companies and jobs", cvs: "CVs", content: "Content" };
const topics = auditTopics.map((id) => ({ id, label: topicNames[id] }));

function Log({ isDemo }: { isDemo: boolean }) {
  const [params, setParams] = useSearchParams();
  const world = worldSchema.safeParse(params.get("world")).data ?? "real";
  const topic = auditTopics.find((name) => name === params.get("topic")) ?? "all";
  const { page, addressOf } = usePage();
  const { data, error, refetch } = useAuditLog(new URLSearchParams({ world, topic, page: String(page) }).toString());
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-4">
        {!isDemo && <Tabs label="Real or made up" tabs={worlds} current={world} onChoose={(world) => setParams({ world, topic })} />}
        <Tabs label="What it is about" tabs={topics} current={topic} onChoose={(topic) => setParams({ world, topic })} />
      </div>
      {error && <LoadFailed error={error} onRetry={() => void refetch()} />}
      {!data && !error && <Loading what="the log" />}
      {data && !error && (
        <>
          <p role="status" className="text-sm text-muted-foreground">
            {count(data.total, "entry", "entries")}
          </p>
          {data.entries.length === 0 ? (
            <Panel className="text-center text-muted-foreground">{page > 1 ? "There is nothing on this page." : "No admin has done anything here yet."}</Panel>
          ) : (
            <Panel className="py-2 sm:px-6 sm:py-2">
              <ul className="divide-y divide-compilex-gray-dark">
                {data.entries.map((entry) => (
                  <Entry key={entry.id} entry={entry} />
                ))}
              </ul>
            </Panel>
          )}
          <Pages page={page} count={Math.ceil(data.total / data.pageSize)} addressOf={addressOf} />
        </>
      )}
    </div>
  );
}

/** What stands between the name of the admin and the name of the thing. */
const verbs: Record<AuditAction, string> = {
  "company.approved": "approved the company",
  "company.rejected": "turned down the company",
  "job.approved": "approved the job",
  "job.rejected": "turned down the job",
  "cv.opened": "opened the CV of",
  "user.role": "changed the role of",
  "user.suspended": "suspended",
  "user.activated": "took back the suspension of",
  "content.edited": "changed the texts of",
  "content.reset": "brought back the original of",
  "content.hidden": "hid",
  "content.shown": "showed again",
};

function Entry({ entry: { action, actor, target, targetId, detail, at } }: { entry: AuditLog["entries"][number] }) {
  const address = addressOf(action, targetId);
  return (
    <li className="space-y-1 py-4">
      <p className="wrap-anywhere">
        <span className="font-medium">{actor ? (actor.isYou ? "You" : actor.name) : "A deleted account"}</span>
        {actor?.isSample && (
          <>
            {" "}
            <SampleBadge />
          </>
        )}{" "}
        {verbs[action]}{" "}
        {target === null ? (
          <span className="text-muted-foreground">something that is gone</span>
        ) : address ? (
          <TextLink to={address}>{target}</TextLink>
        ) : (
          <span className="font-medium">{target}</span>
        )}
      </p>
      <p className="text-sm wrap-anywhere text-muted-foreground">
        <time dateTime={at}>{formatMoment(at)}</time>
        {detail && `, ${detail}`}
      </p>
    </li>
  );
}

function addressOf(action: AuditAction, targetId: string): string | null {
  if (action.startsWith("content.")) return `/admin/content/${targetId}`;
  return action.startsWith("job.") ? `/admin/jobs/${targetId}` : null;
}
