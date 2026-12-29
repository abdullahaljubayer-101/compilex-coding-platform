import { languageNames, type JudgeResult, type TestResult } from "@compilex/shared";
import { CircleCheck, CircleMinus, CircleX, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CodeLanguage } from "./CodeEditor";
import { QueryResult } from "./DataTable";
import { explainLimit, problems } from "./problems";
import { Headline, Printed, UsedUp } from "./RunBox";

interface JudgeReportProps {
  result: JudgeResult;
  /** Whether the result comes from an earlier run of the same code. */
  isSaved?: boolean;
  language: CodeLanguage;
  /** Makes the input of a test easier to read. */
  describeInput?: (input: string) => string;
}

/** What the judge says about an answer. */
export function JudgeReport({ result, isSaved = false, language, describeInput = (input) => input }: JudgeReportProps) {
  const { tests, compileMessage, cpuMs, memoryMb } = result;
  const firstMistake = tests.find(({ status, details }) => details && status !== "accepted" && status !== "not_run");
  const Output = language === "sql" ? QueryResult : Printed;
  return (
    <>
      <Verdict result={result} language={language} />
      {compileMessage !== null && <Printed title="Message of the compiler" text={compileMessage || "No message"} />}
      {compileMessage === null && (
        <ul className="grid gap-2 sm:grid-cols-2">
          {tests.map((test) => (
            <TestLine key={test.number} test={test} />
          ))}
        </ul>
      )}
      {firstMistake?.details && (
        <div className="space-y-3 border-t border-compilex-gray-dark pt-4">
          <Printed title={`Input of test ${firstMistake.number}`} text={describeInput(firstMistake.details.input)} />
          <Output title="Right output" text={firstMistake.details.expected} />
          <Output title="Your output" text={firstMistake.details.output || "Nothing"} />
          {firstMistake.details.errors && <Printed title="Error messages" text={firstMistake.details.errors} />}
        </div>
      )}
      {compileMessage === null && <UsedUp cpuMs={cpuMs} memoryMb={memoryMb} />}
      {isSaved && (
        <p className="text-sm text-muted-foreground">
          The same code was judged before. This is the saved result, and it used up none of your runs.
        </p>
      )}
    </>
  );
}

function Verdict({ result: { verdict, passed, total, tests }, language }: { result: JudgeResult; language: CodeLanguage }) {
  const count = `${passed} of ${total} tests passed.`;
  switch (verdict) {
    case "accepted": {
      const isComplete = tests.some(({ isHidden }) => isHidden);
      return (
        <Headline Icon={CircleCheck} tone="good" title={isComplete ? "Accepted" : "The examples are right"}>
          {isComplete ? `All ${total} tests passed.` : "Now submit your answer to run the hidden tests too."}
        </Headline>
      );
    }
    case "wrong_answer":
      return (
        <Headline Icon={CircleX} tone="bad" title="Wrong answer">
          {count}
        </Headline>
      );
    case "compile_error":
      return <Headline {...problems[verdict]}>{languageNames[language]} could not read the code, so nothing ran.</Headline>;
    case "runtime_error":
      return <Headline {...problems[verdict]}>{count} The tests after the crash did not run.</Headline>;
    default:
      return (
        <Headline {...problems[verdict]}>
          {explainLimit(verdict, language)} {count}
        </Headline>
      );
  }
}

const statusText: Record<TestResult["status"], string> = {
  accepted: "right",
  wrong_answer: "wrong",
  compile_error: "did not run",
  runtime_error: "crashed",
  time_limit: "too slow",
  memory_limit: "too much memory",
  output_limit: "too much output",
  not_run: "did not run",
};

function TestLine({ test: { number, isHidden, status } }: { test: TestResult }) {
  const [Icon, color] =
    status === "accepted"
      ? [CircleCheck, "text-emerald-400"]
      : status === "not_run"
        ? [CircleMinus, "text-gray-400"]
        : [CircleX, "text-compilex-red-light"];
  return (
    <li className="flex items-center gap-2 rounded-md bg-compilex-dark-lighter px-3 py-2 text-sm">
      <Icon className={cn("size-4 shrink-0", color)} aria-hidden />
      <span>
        Test {number}: {statusText[status]}
      </span>
      {isHidden && (
        <span className="ml-auto flex items-center gap-1 text-muted-foreground">
          <EyeOff className="size-3.5" aria-hidden /> hidden
        </span>
      )}
    </li>
  );
}
