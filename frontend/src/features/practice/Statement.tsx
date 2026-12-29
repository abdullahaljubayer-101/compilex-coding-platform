import { inSeconds, languageNames, memoryLimitMb, timeLimitSeconds, type ProblemDetails } from "@compilex/shared";
import { Lightbulb } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { DataTable, QueryResult } from "@/features/code/DataTable";
import { Printed } from "@/features/code/RunBox";
import { Line, RichText } from "@/components/RichText";
import { describeInput, describeOutput } from "./describe-input";

/** Everything that a learner needs to read, from the story to the hints. */
export function Statement({ problem }: { problem: ProblemDetails }) {
  const { statement, given, wanted, limits, languages, functionName, examples, hiddenTests, hints } = problem;
  const isQuery = languages.includes("sql");
  return (
    <>
      <div className="space-y-3 leading-7">
        <RichText paragraphs={statement} />
      </div>
      <Part title={isQuery ? "Tables" : functionName ? "What the function gets" : "Input"}>
        <List items={given} />
      </Part>
      <Part title={isQuery ? "Result" : functionName ? "What it gives back" : "Output"}>
        <List items={wanted} />
      </Part>
      <Part title="Good to know">
        <List items={[...limits, describeLimits(languages)]} />
      </Part>
      {examples.map((example, index) => (
        <Part key={example.input} title={`Example ${index + 1}`}>
          {example.tables?.map(({ name, columns, rows }) => <DataTable key={name} title={name} columns={columns} rows={rows} />) ?? (
            <Printed title={functionName ? "Call" : "Input"} label={`Input of example ${index + 1}`} text={describeInput(problem, example.input)} />
          )}
          {isQuery ? (
            <QueryResult title="Result" text={example.expected} />
          ) : (
            <Printed title={functionName ? "Result" : "Output"} label={`Right output of example ${index + 1}`} text={describeOutput(problem, example.expected)} />
          )}
          <p className="text-sm leading-6 text-gray-300">
            <Line text={example.explanation} />
          </p>
        </Part>
      ))}
      <p className="border-t border-compilex-gray-dark pt-5 text-sm text-muted-foreground">
        {hiddenTests} more tests are hidden. Submit runs them too, and shows only whether your answer passed.
      </p>
      <Hints hints={hints} />
    </>
  );
}

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-3 border-t border-compilex-gray-dark pt-5">
    <h2 className="font-semibold">{title}</h2>
    {children}
  </section>
);

/** A single sentence needs no bullet. */
function List({ items }: { items: string[] }) {
  if (items.length === 1) {
    return (
      <p className="leading-7">
        <Line text={items[0]!} />
      </p>
    );
  }
  return (
    <ul className="list-disc space-y-1.5 pl-5 leading-7 marker:text-compilex-red-light">
      {items.map((item) => (
        <li key={item}>
          <Line text={item} />
        </li>
      ))}
    </ul>
  );
}

const inWords = new Intl.ListFormat("en");

function describeLimits(languages: ProblemDetails["languages"]): string {
  const times = Map.groupBy(languages, (language) => timeLimitSeconds[language]);
  const parts = [...times]
    .toSorted(([a], [b]) => a - b)
    .map(([seconds, names]) => `${inSeconds(seconds)} in ${inWords.format(names.map((name) => languageNames[name]))}`);
  return `Each test may take ${inWords.format(parts)}. It may use ${memoryLimitMb} MB of memory.`;
}

function Hints({ hints }: { hints: string[] }) {
  const [shown, setShown] = useState(0);
  return (
    <section aria-labelledby="hints" className="space-y-4 border-t border-compilex-gray-dark pt-5">
      <h2 id="hints" className="flex items-center gap-2 font-semibold">
        <Lightbulb className="size-5 text-amber-300" aria-hidden /> Hints
      </h2>
      <ol aria-live="polite" className="list-decimal space-y-3 pl-5 leading-7 marker:text-muted-foreground">
        {hints.slice(0, shown).map((hint) => (
          <li key={hint}>
            <Line text={hint} />
          </li>
        ))}
      </ol>
      {shown < hints.length ? (
        <Button variant="outline" onClick={() => setShown(shown + 1)}>
          {shown === 0 ? "Show a hint" : "Show the next hint"} ({shown + 1} of {hints.length})
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">These are all hints.</p>
      )}
    </section>
  );
}
