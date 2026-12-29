import { languageNames, type ProblemDetails, type SubmissionSummary } from "@compilex/shared";
import { ChevronDown, CircleCheck, CircleX } from "lucide-react";
import { useId, useState } from "react";
import { useSubmission, useSubmissions } from "@/api/practice";
import { LoadFailed } from "@/components/LoadFailed";
import { SampleBadge } from "@/components/PersonBadges";
import { Panel } from "@/components/ui/panel";
import { JudgeReport } from "@/features/code/JudgeReport";
import { problems } from "@/features/code/problems";
import { Printed } from "@/features/code/RunBox";
import { formatAgo } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { describeInput } from "./describe-input";

export function PastSubmissions({ problem }: { problem: ProblemDetails }) {
  const { data, error, refetch } = useSubmissions(problem.slug);
  return (
    <Panel aria-labelledby="past" className="space-y-4 p-4 sm:p-6">
      <h2 id="past" className="text-lg font-semibold">
        Your past answers
      </h2>
      {error && !data && <LoadFailed error={error} onRetry={() => void refetch()} />}
      {data?.submissions.length === 0 && (
        <p className="text-muted-foreground">Every answer that you submit is kept here, with your code and the result. Only you can see it.</p>
      )}
      {data && data.submissions.length > 0 && (
        <ul className="divide-y divide-compilex-gray-dark">
          {data.submissions.map((submission) => (
            <Entry key={submission.id} problem={problem} submission={submission} />
          ))}
        </ul>
      )}
    </Panel>
  );
}

function titleOf({ verdict }: SubmissionSummary): string {
  if (verdict === "accepted") return "Accepted";
  return verdict === "wrong_answer" ? "Wrong answer" : problems[verdict].title;
}

function Entry({ problem, submission }: { problem: ProblemDetails; submission: SubmissionSummary }) {
  const [isOpen, setIsOpen] = useState(false);
  const id = useId();
  const { verdict, language, passed, total, createdAt, isSample } = submission;
  const isRight = verdict === "accepted";
  const Icon = isRight ? CircleCheck : CircleX;
  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center gap-3 rounded-md py-1 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
      >
        <Icon className={cn("size-5 shrink-0", isRight ? "text-emerald-400" : "text-compilex-red-light")} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 font-medium text-white">
            {titleOf(submission)} {isSample && <SampleBadge />}
          </span>
          <span className="block text-sm text-muted-foreground">
            {languageNames[language]}, {passed} of {total} tests, {formatAgo(createdAt)}
          </span>
        </span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground", isOpen && "rotate-180")} aria-hidden />
      </button>
      <div id={id} hidden={!isOpen}>
        {isOpen && <Details problem={problem} submission={submission} />}
      </div>
    </li>
  );
}

function Details({ problem, submission: { id, isSample } }: { problem: ProblemDetails; submission: SubmissionSummary }) {
  const { data, error, refetch } = useSubmission(id);
  if (error && !data) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!data) return <p className="py-4 text-sm text-muted-foreground">Loading your answer</p>;
  return (
    <div className="space-y-4 pt-3 pb-2">
      {isSample && (
        <p className="text-sm text-muted-foreground">An example that every demo visit starts with, so that this list is not empty.</p>
      )}
      <Printed title="Your code" text={data.code} />
      {data.result && (
        <JudgeReport result={data.result} language={data.language} describeInput={(input) => describeInput(problem, input)} />
      )}
    </div>
  );
}
