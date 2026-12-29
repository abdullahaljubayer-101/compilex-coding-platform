import type { FreeLimits, Used } from "@compilex/shared";
import { Meter } from "@/components/Meter";
import { Panel } from "@/components/ui/panel";
import { formatUntil } from "@/lib/dates";

const partNames = { live: "Real accounts", demo: "The demo" };
const reasons = {
  used_up: "Its free part is used up.",
  slow: "It did not answer in time.",
  down: "It has a problem, or cannot be reached.",
  misconfigured: "Please check its key and its model in the settings of the server.",
  refused: "It refused a question.",
};

/** What the site has used of everything that is free only up to a point. Only real admins see it. */
export const FreeLimitsPanel = ({ limits: { parts, openVisits, aiCompanies, models } }: { limits: FreeLimits }) => (
  <section aria-labelledby="limits" className="space-y-4">
    <h2 id="limits" className="text-xl font-semibold">
      Free limits
    </h2>
    <p className="max-w-prose text-sm text-muted-foreground">The site stops by itself before anything could cost money. At 100%, visitors read when it works again.</p>
    <div className="grid gap-4 lg:grid-cols-2">
      {parts.map(({ part, runsToday, runs, computingSeconds, questionsToday }) => (
        <Panel key={part} className="space-y-4 sm:p-6">
          <h3 className="font-semibold">{partNames[part]}</h3>
          <Usage label="Code runs today" used={runsToday} />
          <Usage label="Code runs in 30 days" used={runs} />
          <Usage label="Computing time in 30 days, in seconds" used={computingSeconds} />
          <Usage label="Questions to the assistant today" used={questionsToday} />
          {part === "demo" && <Usage label="Open demo visits" used={openVisits} />}
        </Panel>
      ))}
    </div>
    <Panel className="space-y-4 sm:p-6">
      <h3 className="font-semibold">AI models of the assistant</h3>
      {aiCompanies.map(({ name, questionsToday }) => (
        <Usage key={name} label={`Questions to ${name} today, a limit of our own`} used={questionsToday} />
      ))}
      {models.length === 0 ? (
        <p className="text-sm text-muted-foreground">No company has a key, so the assistant is off. The file docs/AI-PROVIDERS.md names the free ones.</p>
      ) : (
        <ol className="space-y-3 text-sm">
          {models.map(({ name, rest }) => (
            <li key={name} className="space-y-1">
              <p className="wrap-anywhere">
                {name}: <span className={rest ? "text-amber-200" : "text-green-300"}>{rest ? `rests, back ${formatUntil(rest.until)}` : "ready"}</span>
              </p>
              {rest && (
                <p className="wrap-anywhere text-muted-foreground">
                  {reasons[rest.reason]} {rest.detail}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </Panel>
  </section>
);

const Usage = ({ label, used: { used, max } }: { label: string; used: Used }) => (
  <div className="space-y-1.5">
    <p className="flex justify-between gap-4 text-sm">
      <span>{label}</span>
      <span className="whitespace-nowrap text-muted-foreground tabular-nums">
        {used.toLocaleString("en")} of {max.toLocaleString("en")}
      </span>
    </p>
    <Meter part={Math.min(1, used / max)} />
  </div>
);
