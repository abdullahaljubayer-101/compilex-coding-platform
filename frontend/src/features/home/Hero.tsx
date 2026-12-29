import { useState } from "react";
import { Link } from "react-router";
import { useMe } from "@/api/me";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { homeOf } from "@/lib/roles";
import { fixes, runTests } from "./bug";
import { BugHunt } from "./BugHunt";
import { Mark } from "./Mark";

/** The page does not talk about coding. It starts with a bug that the visitor can fix at once. */
export function Hero() {
  const [fix, setFix] = useState(fixes[0]!);
  const run = runTests(fix);
  const [first, second] = run.isFixed ? ["You", "got it"] : ["Find", "the bug"];
  return (
    <section className="border-b border-compilex-gray-dark px-4 pt-28 pb-16 sm:pt-36 lg:pb-28">
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] lg:items-center">
        <div className="space-y-8">
          <h1 className="text-6xl leading-[0.95] font-extrabold tracking-tighter sm:text-8xl xl:text-9xl">
            {first} <br />
            {second}
            <Mark isFixed={run.isFixed} />
          </h1>
          <p className="max-w-lg text-lg leading-8 text-gray-300">
            {run.isFixed
              ? "Read, try, look at the tests, try again. CompileX has 30 problems like this, from algorithms to databases, and most of them are longer than one line."
              : "One condition is wrong, and one test knows it. On CompileX you practice exactly this: write code, let tests judge it, and learn from what fails."}
          </p>
          <Start />
        </div>
        <BugHunt chosen={fix} run={run} onChoose={setFix} />
      </div>
    </section>
  );
}

function Start() {
  const { user } = useMe();
  const big = "h-13 px-7 text-base";
  return (
    <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
      {user ? (
        <Button asChild className={big}>
          <Link to={homeOf[user.role]}>Go on where you were</Link>
        </Button>
      ) : (
        <>
          <Button asChild className={big}>
            <Link to="/demo">Try the demo</Link>
          </Button>
          <TextLink to="/sign-up">Create an account</TextLink>
        </>
      )}
    </div>
  );
}
