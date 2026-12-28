import type { ApplicationStatus } from "@compilex/shared";
import type { Application, ApplicationEvent } from "../../ports/application-repository.ts";
import { chance } from "../people/samples.ts";

const minute = 60_000;
const day = 24 * 60 * minute;

/** When a sample company answers, counted from the moment of the application. */
const automaticAnswers = [
  { after: 2 * minute, status: "in_review" },
  { after: day, status: "interview" },
  { after: 3 * day, status: "decision" },
] as const;

export interface Answers {
  status: ApplicationStatus;
  /** The oldest first. */
  history: { status: ApplicationStatus; at: Date }[];
  /** When the next automatic answer comes. */
  nextAt: Date | null;
}

/**
 * Where an application stands. A sample company has nobody who could answer, so its answers follow from the time
 * whenever somebody looks. No job has to run for it, and none can be late. Taking the application back stops them.
 */
export function answersOf(application: Application, events: ApplicationEvent[], now: Date): Answers {
  const written = events.map(({ status, createdAt }) => ({ status, at: createdAt }));
  if (!application.isAutomatic) return { status: application.status, history: written, nextAt: null };

  const withdrawn = written.find(({ status }) => status === "withdrawn");
  const end = withdrawn?.at ?? now;
  const answers = automaticAnswers.map(({ after, status }) => ({
    status: status === "decision" ? decisionOf(application) : status,
    at: new Date(application.createdAt.getTime() + after),
  }));
  const history = [
    { status: "received" as const, at: application.createdAt },
    ...answers.filter(({ at }) => at <= end),
    ...(withdrawn ? [withdrawn] : []),
  ];
  const next = withdrawn ? undefined : answers.find(({ at }) => at > now);
  return { status: history.at(-1)!.status, history, nextAt: next?.at ?? null };
}

/** The status alone, for lists. It needs no events, because only taking it back is written down. */
export function statusOf(application: Application, now: Date): ApplicationStatus {
  return application.isAutomatic && application.status !== "withdrawn" ? answersOf(application, [], now).status : application.status;
}

/** Half of them end with an offer. Which ones follows from the id, so it never changes again. */
const decisionOf = ({ id }: Application): ApplicationStatus => (chance(id, "decision") < 0.5 ? "offer" : "rejected");
