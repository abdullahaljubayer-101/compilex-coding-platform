import type { FreeLimits, Numbers, WorldNumbers } from "@compilex/shared";
import { questionsPerDay } from "../../policies/ai-budgets.ts";
import { demoLimits } from "../../policies/limits.ts";
import { isDemoUser } from "../../policies/permissions.ts";
import { daysOfMonth, runBudgets, type Pool } from "../../policies/run-budgets.ts";
import type { AiProvider } from "../../ports/ai-provider.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Repositories } from "../../ports/database.ts";
import type { Scope } from "../../ports/scope.ts";
import type { User } from "../../ports/user-repository.ts";
import { everyonesQuestions } from "../assistant/allowance.ts";
import { questionsTo } from "../assistant/switchboard.ts";
import { dayOf, daysLater, startOf } from "../days.ts";
import { everyonesRuns } from "../judge/quota.ts";
import { scopeOfWorld } from "./audit-log.ts";

export interface NumbersService {
  read(admin: User): Promise<Numbers>;
}

interface Parts {
  repositories: Repositories;
  aiProviders: AiProvider[];
  clock: Clock;
}

const daysShown = 14;
const pools: Pool[] = ["live", "demo"];
/** Only the total is asked for. */
const noRows = { limit: 1, offset: 0 };

export function createNumbersService({ repositories, aiProviders, clock }: Parts): NumbersService {
  const { numbers, jobs, companies, usage, demoVisits, aiRests } = repositories;

  async function countWorld(scope: Scope): Promise<WorldNumbers> {
    const now = clock();
    const firstDay = daysLater(dayOf(now), 1 - daysShown);
    const [rows, open, waiting, companiesWaiting] = await Promise.all([
      numbers.count(scope, { joined: startOf(daysLater(dayOf(now), -6)), days: startOf(firstDay) }),
      jobs.search(scope, { words: [], now, ...noRows }),
      jobs.list(scope, { statuses: ["pending"], ...noRows }),
      companies.list(scope, { status: "pending", ...noRows }),
    ]);
    const sum = (matches: (group: (typeof rows.people)[number]) => boolean) =>
      rows.people.filter(matches).reduce((total, { count }) => total + count, 0);
    return {
      people: {
        learners: sum(({ role }) => role === "learner"),
        employers: sum(({ role }) => role === "employer"),
        admins: sum(({ role }) => role === "admin"),
        suspended: sum(({ status }) => status === "suspended"),
        joinedLately: rows.joined,
      },
      answers: {
        ...rows.answers,
        days: Array.from({ length: daysShown }, (_, index) => {
          const day = daysLater(firstDay, index);
          return rows.days.find((known) => known.day === day) ?? { day, total: 0, accepted: 0 };
        }),
      },
      lessonsPassed: rows.lessonsPassed,
      jobs: { open: open.total, waiting: waiting.total, companiesWaiting: companiesWaiting.total, applications: rows.applications },
    };
  }

  async function readLimits(): Promise<FreeLimits> {
    const now = clock();
    const today = dayOf(now);
    const limited = new Map(aiProviders.flatMap(({ company, questionsPerDay }) => (questionsPerDay === null ? [] : [[company, questionsPerDay]])));
    const buckets = [...pools.flatMap((pool) => [everyonesRuns(pool), everyonesQuestions(pool)]), ...[...limited.keys()].map(questionsTo)];
    const [days, visits, rests] = await Promise.all([usage.read(buckets, daysLater(today, 1 - daysOfMonth)), demoVisits.count(), aiRests.list()]);
    const usedToday = (name: string) => days.find(({ bucket, day }) => bucket === name && day === today)?.runs ?? 0;
    const parts = pools.map((pool) => {
      const month = days.filter(({ bucket }) => bucket === everyonesRuns(pool));
      const add = (key: "runs" | "cpuMs") => month.reduce((total, day) => total + day[key], 0);
      const budget = runBudgets[pool].everyone;
      return {
        part: pool,
        runsToday: { used: usedToday(everyonesRuns(pool)), max: budget.runsPerDay },
        runs: { used: add("runs"), max: budget.runsPerMonth },
        computingSeconds: { used: Math.round(add("cpuMs") / 1000), max: budget.cpuSecondsPerMonth },
        questionsToday: { used: usedToday(everyonesQuestions(pool)), max: questionsPerDay[pool].everyone },
      };
    });
    const models = aiProviders.map(({ id }) => {
      const rest = rests.find(({ provider, until }) => provider === id && until > now);
      return { name: id, rest: rest ? { until: rest.until.toISOString(), reason: rest.reason, detail: rest.detail } : null };
    });
    const aiCompanies = [...limited].map(([name, max]) => ({ name, questionsToday: { used: usedToday(questionsTo(name)), max } }));
    return { parts, openVisits: { used: visits, max: demoLimits.openVisits }, aiCompanies, models };
  }

  return {
    async read(admin) {
      // Real numbers are not even counted for the demo.
      if (isDemoUser(admin)) return { real: null, sample: await countWorld(scopeOfWorld(admin, "sample")), limits: null };
      const [real, sample, limits] = await Promise.all([
        countWorld(scopeOfWorld(admin, "real")),
        countWorld(scopeOfWorld(admin, "sample")),
        readLimits(),
      ]);
      return { real, sample, limits };
    },
  };
}
