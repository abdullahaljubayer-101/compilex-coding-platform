import {
  applicationStatusNames,
  jobLevelNames,
  jobTypeNames,
  type ApplicationStatus,
  type CompanyStatus,
  type JobStatus,
  type JobSummary,
} from "@compilex/shared";
import { Banknote, Briefcase, MapPin, TrendingUp, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  quiet: "border-compilex-gray-light text-gray-200",
  waiting: "border-sky-400/40 bg-sky-400/10 text-sky-200",
  good: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  bad: "border-compilex-red/50 bg-compilex-red/10 text-compilex-red-light",
};

const Pill = ({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) => (
  <span className={cn("inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", tones[tone])}>{children}</span>
);

const applicationTones: Record<ApplicationStatus, keyof typeof tones> = {
  ...{ received: "quiet", in_review: "waiting", interview: "waiting", offer: "good", rejected: "bad", withdrawn: "quiet" },
};
export const ApplicationBadge = ({ status }: { status: ApplicationStatus }) => (
  <Pill tone={applicationTones[status]}>{applicationStatusNames[status]}</Pill>
);

const jobStatuses: Record<JobStatus, [keyof typeof tones, string]> = {
  draft: ["quiet", "Draft"],
  pending: ["waiting", "Waits for approval"],
  published: ["good", "Online"],
  rejected: ["bad", "Not approved"],
  closed: ["quiet", "Closed"],
};
export const JobBadge = ({ status }: { status: JobStatus }) => <Pill tone={jobStatuses[status][0]}>{jobStatuses[status][1]}</Pill>;

const companyStatuses: Record<CompanyStatus, [keyof typeof tones, string]> = {
  pending: ["waiting", "Waits for approval"],
  approved: ["good", "Approved"],
  rejected: ["bad", "Not approved"],
};
export const CompanyBadge = ({ status }: { status: CompanyStatus }) => (
  <Pill tone={companyStatuses[status][0]}>{companyStatuses[status][1]}</Pill>
);

type Facts = Pick<JobSummary, "location" | "isRemote" | "type" | "level" | "salary">;

/** Where, how much and for whom, in one line. */
export const JobFacts = ({ location, isRemote, type, level, salary }: Facts) => (
  <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-gray-300">
    <Fact Icon={MapPin}>{isRemote && !/remote/i.test(location) ? `Remote, ${location}` : location}</Fact>
    <Fact Icon={Briefcase}>{jobTypeNames[type]}</Fact>
    <Fact Icon={TrendingUp}>{jobLevelNames[level]}</Fact>
    {salary && <Fact Icon={Banknote}>{salary}</Fact>}
  </ul>
);

const Fact = ({ Icon, children }: { Icon: LucideIcon; children: ReactNode }) => (
  <li className="flex min-w-0 items-center gap-1.5">
    <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    <span className="min-w-0 wrap-anywhere">{children}</span>
  </li>
);

export const Skills = ({ skills }: { skills: string[] }) => (
  <ul aria-label="Skills" className="flex flex-wrap gap-2">
    {skills.map((skill) => (
      <li key={skill} className="rounded bg-compilex-gray-dark px-2 py-0.5 text-xs wrap-anywhere text-gray-300">
        {skill}
      </li>
    ))}
  </ul>
);

/** A text that somebody else has written: only paragraphs and lists with "- ", and no links that could be clicked. */
export function PlainText({ text }: { text: string }) {
  const blocks: { isList: boolean; lines: string[] }[] = [];
  let isNew = true;
  for (const line of text.split("\n")) {
    const isItem = /^[-*•] /.test(line);
    const last = blocks.at(-1);
    if (line.trim() !== "") {
      if (last && last.isList === isItem && !isNew) last.lines.push(isItem ? line.slice(2) : line);
      else blocks.push({ isList: isItem, lines: [isItem ? line.slice(2) : line] });
    }
    isNew = line.trim() === "";
  }
  return (
    <div className="space-y-4 leading-7 wrap-anywhere text-gray-200">
      {blocks.map(({ isList, lines }, index) =>
        isList ? (
          <ul key={index} className="list-disc space-y-1.5 pl-5 marker:text-compilex-red-light">
            {lines.map((line, place) => (
              <li key={place}>{line}</li>
            ))}
          </ul>
        ) : (
          <p key={index} className="whitespace-pre-line">
            {lines.join("\n")}
          </p>
        ),
      )}
    </div>
  );
}
