import { Check, X } from "lucide-react";
import { TextLink } from "@/components/TextLink";
import { cn } from "@/lib/utils";
import { fixes, type runTests } from "./bug";

interface BugHuntProps {
  chosen: (typeof fixes)[number];
  run: ReturnType<typeof runTests>;
  onChoose: (fix: (typeof fixes)[number]) => void;
}

export function BugHunt({ chosen, run: { results, passed, isFixed }, onChoose }: BugHuntProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-compilex-gray-light bg-compilex-dark-lighter">
      <pre className="overflow-x-auto px-5 py-5 text-sm leading-7 sm:px-6 sm:text-base sm:leading-8">
        <code>
          <span className="text-gray-400">{"// Delivery costs 4.\n// It is free from 50 on."}</span>
          {"\n"}
          <span className="text-purple-300">function</span> <span className="text-blue-300">delivery</span>(total) {"{"}
          {"\n  "}
          <span className="text-purple-300">return</span>{" "}
          <mark className={cn("rounded-sm px-1 text-white transition-colors", isFixed ? "bg-emerald-500/30" : "bg-compilex-red/40")}>{chosen.condition}</mark> ? 0 : 4;
          {"\n}"}
        </code>
      </pre>

      <fieldset className="border-t border-compilex-gray-dark px-5 py-4 sm:px-6">
        <legend className="sr-only">Which condition is right?</legend>
        <p aria-hidden className="mb-3 text-sm text-muted-foreground">
          Which condition is right?
        </p>
        <div className="flex flex-wrap gap-2">
          {fixes.map((fix) => (
            <label
              key={fix.id}
              className="cursor-pointer rounded-md border border-compilex-gray-light px-3 py-2 font-mono text-sm transition-colors [font-variant-ligatures:none] hover:border-white has-checked:border-white has-checked:bg-compilex-gray-dark has-focus-visible:ring-2 has-focus-visible:ring-ring"
            >
              <input type="radio" name="fix" className="sr-only" checked={fix === chosen} onChange={() => onChoose(fix)} />
              {fix.condition}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="border-t border-compilex-gray-dark px-5 py-4 sm:px-6">
        <ul className="space-y-2 font-mono text-sm">
          {results.map(({ total, expected, actual }) => {
            const isRight = expected === actual;
            return (
              <li key={total} className="flex items-center gap-3">
                {isRight ? <Check className="size-4 text-emerald-400" aria-label="Passed" /> : <X className="size-4 text-compilex-red-light" aria-label="Failed" />}
                <span className="w-32">delivery({total})</span>
                <span className={isRight ? "text-muted-foreground" : "text-compilex-red-light"}>{isRight ? actual : `${actual}, should be ${expected}`}</span>
              </li>
            );
          })}
        </ul>
        <p role="status" className="mt-4 text-sm text-gray-200">
          {isFixed ? "All 4 tests passed." : `${passed} of ${results.length} tests passed.`}
          {isFixed && (
            <>
              {" "}
              <TextLink to="/practice/problem/two-sum">Now a real one</TextLink>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
