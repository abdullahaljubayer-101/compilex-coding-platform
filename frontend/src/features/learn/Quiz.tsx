import { badgeInfo, type LessonDetails, type QuizQuestion, type QuizResult } from "@compilex/shared";
import { ArrowRight, CircleCheck, CircleX, GraduationCap, ListChecks, Trophy } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { messageOf } from "@/api/client";
import { useQuiz } from "@/api/learning";
import { useMe } from "@/api/me";
import { Notice } from "@/components/Notice";
import { Line } from "@/components/RichText";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { Headline } from "@/features/code/RunBox";
import { badgeIcons } from "@/features/ranking/badge-icons";
import { readDraft, saveDraft } from "@/lib/drafts";
import { withNext } from "@/lib/next-path";
import { cn } from "@/lib/utils";
import { CodeBlock } from "./CodeBlock";
import { lessonPath } from "./describe";

type Feedback = QuizResult["answers"][number];

/**
 * The questions of a lesson. The browser does not know the right answers. It sends the chosen ones, and gets back which
 * of them are right and why.
 */
export function Quiz({ lesson }: { lesson: LessonDetails }) {
  const { quiz, course, slug, passed } = lesson;
  const { me, user } = useMe();
  const attempt = useQuiz(course.slug, slug);
  const form = useRef<HTMLFormElement>(null);

  // They stay in this tab, so nobody loses them on the way into the demo.
  const draft = `quiz:${course.slug}/${slug}`;
  const [chosen, setChosen] = useState<(number | null)[]>(() => readChoices(draft, quiz));
  /** Null for a question that got another answer since the last check. */
  const [feedback, setFeedback] = useState<(Feedback | null)[]>([]);
  const [isIncomplete, setIsIncomplete] = useState(false);

  function choose(question: number, option: number) {
    const next = chosen.with(question, option);
    setChosen(next);
    saveDraft(draft, JSON.stringify(next));
    setFeedback(feedback.map((entry, index) => (index === question ? null : entry)));
    // The old result belongs to the old answers.
    attempt.reset();
    if (!next.includes(null)) setIsIncomplete(false);
  }

  function check() {
    const missing = chosen.indexOf(null);
    setIsIncomplete(missing >= 0);
    if (missing >= 0) return form.current?.querySelector<HTMLInputElement>(`input[name="question-${missing}"]`)?.focus();
    if (!attempt.isPending) attempt.mutate({ answers: chosen.map(Number) }, { onSuccess: ({ answers }) => setFeedback(answers) });
  }

  return (
    <Panel aria-labelledby="quiz" className="space-y-6">
      <header className="space-y-2">
        <h2 id="quiz" className="flex items-center gap-2 text-xl font-semibold">
          <ListChecks className="size-5 text-compilex-red-light" aria-hidden /> Quiz
        </h2>
        <p className="text-sm leading-6 text-muted-foreground">
          {passed
            ? "You have passed this quiz. You can take it again as often as you like, but it brings points only once."
            : `${quiz.length} questions about this lesson. You pass when all answers are right, and you can try as often as you like.`}
        </p>
      </header>
      <form
        ref={form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          check();
        }}
        className="space-y-8"
      >
        {quiz.map((question, index) => (
          <Question
            key={question.prompt}
            question={question}
            index={index}
            chosen={chosen[index] ?? null}
            feedback={feedback[index] ?? null}
            onChoose={(option) => choose(index, option)}
          />
        ))}
        {me && !user && <WayIn />}
        {user && (
          <Button type="submit" aria-disabled={attempt.isPending} className="aria-disabled:opacity-50">
            {feedback.length > 0 ? "Check again" : "Check my answers"}
          </Button>
        )}
      </form>
      {/* Always there, so screen readers hear what appears in it. */}
      <div aria-live="polite" className="space-y-4 empty:hidden">
        {isIncomplete && <Notice>Choose an answer for every question first.</Notice>}
        {attempt.error && <Notice>{messageOf(attempt.error)}</Notice>}
        {attempt.data && !attempt.isPending && !isIncomplete && <Outcome result={attempt.data} lesson={lesson} />}
      </div>
    </Panel>
  );
}

function readChoices(draft: string, quiz: QuizQuestion[]): (number | null)[] {
  let kept: unknown;
  try {
    kept = JSON.parse(readDraft(draft) ?? "null");
  } catch {
    kept = null;
  }
  // The lesson can have changed since then.
  return quiz.map(({ options }, index) => {
    const choice: unknown = Array.isArray(kept) ? kept[index] : null;
    return typeof choice === "number" && options[choice] !== undefined ? choice : null;
  });
}

interface QuestionProps {
  question: QuizQuestion;
  index: number;
  chosen: number | null;
  feedback: Feedback | null;
  onChoose: (option: number) => void;
}

function Question({ question: { prompt, code, options }, index, chosen, feedback, onChoose }: QuestionProps) {
  const explanation = `why-${index}`;
  return (
    <fieldset className="min-w-0 space-y-4" aria-describedby={feedback ? explanation : undefined}>
      <legend className="mb-4 leading-7 font-medium">
        <span className="text-muted-foreground">{index + 1}.</span> <Line text={prompt} />
      </legend>
      {code && <CodeBlock code={code.text} language={code.language} label={`Code of question ${index + 1}`} />}
      <div className="space-y-2">
        {options.map((option, place) => (
          <label
            key={option}
            className={cn(
              "flex cursor-pointer gap-3 rounded-lg border border-compilex-gray-light p-3 leading-6 hover:border-gray-400 has-focus-visible:ring-2 has-focus-visible:ring-ring",
              chosen === place && "border-gray-300 bg-compilex-gray-dark",
              chosen === place && feedback && (feedback.isRight ? "border-emerald-400" : "border-compilex-red-light"),
            )}
          >
            <input
              type="radio"
              name={`question-${index}`}
              checked={chosen === place}
              onChange={() => onChoose(place)}
              className="mt-1 size-4 shrink-0 accent-compilex-red outline-hidden"
            />
            <span className="min-w-0 break-words whitespace-pre-wrap">
              <Line text={option} />
            </span>
          </label>
        ))}
      </div>
      {feedback && (
        <div id={explanation}>
          <Headline Icon={feedback.isRight ? CircleCheck : CircleX} tone={feedback.isRight ? "good" : "bad"} title={feedback.isRight ? "Right" : "Not right"}>
            <Line text={feedback.why} />
          </Headline>
        </div>
      )}
    </fieldset>
  );
}

/** Only signed-in people have a place for their progress. The demo needs no account. */
function WayIn() {
  const { me } = useMe();
  const location = useLocation();
  const isHalfSignedIn = me?.state === "second_step";
  return (
    <div className="space-y-3 rounded-md border border-compilex-gray-light bg-compilex-gray-dark/60 p-4">
      <p className="text-sm leading-6">
        {isHalfSignedIn
          ? "Finish the sign-in to check your answers. They stay here."
          : "To check your answers, open the demo with one click. It is free and needs no account. Your answers stay here."}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link to={withNext(isHalfSignedIn ? "/second-step" : "/demo", location)}>{isHalfSignedIn ? "Finish the sign-in" : "Try the demo"}</Link>
        </Button>
        {!isHalfSignedIn && (
          <Button asChild variant="outline">
            <Link to={withNext("/sign-in", location)}>Sign in</Link>
          </Button>
        )}
      </div>
    </div>
  );
}

function Outcome({ result, lesson: { course, following } }: { result: QuizResult; lesson: LessonDetails }) {
  const { user } = useMe();
  const { answers, isPassed, xp, newLevel, newBadges, finishesCourse } = result;
  if (!isPassed) {
    const right = answers.filter(({ isRight }) => isRight).length;
    return (
      <Headline Icon={CircleX} tone="warning" title={`${right} of ${answers.length} answers are right`}>
        Read why above, choose again and check once more.
      </Headline>
    );
  }
  return (
    <>
      {xp > 0 ? (
        <Headline Icon={Trophy} tone="good" title={`Passed: +${xp} XP`}>
          All answers are right, and today counts for your streak.
          {newLevel !== null && ` You have reached level ${newLevel}!`}
        </Headline>
      ) : (
        <Headline Icon={CircleCheck} tone="good" title="Passed">
          {user?.role === "learner"
            ? "All answers are right. You had passed this quiz before, so it brings no new points."
            : "All answers are right. Your progress is kept, but points belong to learners."}
        </Headline>
      )}
      {finishesCourse && (
        <Headline Icon={GraduationCap} tone="good" title="Course finished">
          You have passed every lesson of {course.title}. Well done!
        </Headline>
      )}
      {newBadges.map((badge) => (
        <Headline key={badge} Icon={badgeIcons[badge]} tone="good" title={`New badge: ${badgeInfo[badge].name}`}>
          <TextLink to={`/people/${user?.username}`}>See all your badges</TextLink>
        </Headline>
      ))}
      <Button asChild className="h-auto min-h-10 whitespace-normal">
        {following && !finishesCourse ? (
          <Link to={lessonPath(course.slug, following.slug)}>
            Next lesson: {following.title} <ArrowRight aria-hidden />
          </Link>
        ) : (
          <Link to={`/learn/course/${course.slug}`}>
            Back to the course <ArrowRight aria-hidden />
          </Link>
        )}
      </Button>
    </>
  );
}
