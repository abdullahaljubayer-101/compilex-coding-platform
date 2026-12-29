import type { NumbersRepository } from "../../../ports/numbers-repository.ts";
import type { RunStep } from "../store.ts";

const dayInDhaka = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" });

export function createMemoryNumbersRepository(run: RunStep): NumbersRepository {
  return {
    count: (scope, since) =>
      run((store) => {
        const inScope = <T extends { workspaceId: string }>(rows: Map<string, T>) =>
          [...rows.values()].filter(({ workspaceId }) => scope.reads.includes(workspaceId));
        const [people, answers] = [inScope(store.users), inScope(store.submissions)];
        const summarize = (some: typeof answers) => ({
          total: some.length,
          accepted: some.filter(({ verdict }) => verdict === "accepted").length,
        });
        const lately = Map.groupBy(
          answers.filter(({ createdAt }) => createdAt >= since.days),
          ({ createdAt }) => dayInDhaka.format(createdAt),
        );
        const groups = Map.groupBy(people, ({ role, status }) => `${role} ${status}`);
        return {
          people: [...groups.values()].map((group) => ({ role: group[0]!.role, status: group[0]!.status, count: group.length })),
          joined: people.filter(({ createdAt }) => createdAt >= since.joined).length,
          answers: summarize(answers),
          days: [...lately].map(([day, some]) => ({ day, ...summarize(some) })).sort((a, b) => (a.day < b.day ? -1 : 1)),
          lessonsPassed: inScope(store.passedLessons).length,
          applications: inScope(store.applications).filter(({ status }) => status !== "withdrawn").length,
        };
      }),
  };
}
