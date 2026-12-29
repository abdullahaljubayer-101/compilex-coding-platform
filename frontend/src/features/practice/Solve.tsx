import {
  badgeInfo,
  judgeResultSchema,
  languageNames,
  solutionSchema,
  submissionResultSchema,
  type JudgeResult,
  type ProblemDetails,
  type SubmissionResult,
} from "@compilex/shared";
import { CalendarClock, RotateCcw, Trophy } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { z } from "zod";
import { ApiError, messageOf } from "@/api/client";
import { useMe, useSwitchRole } from "@/api/me";
import { useRefreshPractice, useServerDrafts } from "@/api/practice";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading } from "@/components/Page";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { HintPanel } from "@/features/assistant/HintPanel";
import { CodeEditor, type CodeEditorHandle, type CodeLanguage } from "@/features/code/CodeEditor";
import { JudgeReport } from "@/features/code/JudgeReport";
import { LanguageField } from "@/features/code/LanguageField";
import { RunActions, RunButton } from "@/features/code/RunActions";
import { Headline, RunBox } from "@/features/code/RunBox";
import { useRun } from "@/features/code/use-run";
import { badgeIcons } from "@/features/ranking/badge-icons";
import { readDraft, saveDraft } from "@/lib/drafts";
import { describeInput } from "./describe-input";
import type { DraftState } from "./draft-saver";
import { PastSubmissions } from "./PastSubmissions";
import { useDraft } from "./use-draft";

/** The editor with everything around it. What it shows depends on who looks at the page. */
export function Solve({ problem }: { problem: ProblemDetails }) {
  const { me, user, error, retry } = useMe();
  const drafts = useServerDrafts(problem.slug, user !== null && user.role !== "employer");

  if (error && !me) return <LoadFailed error={error} onRetry={() => void retry()} />;
  if (user?.role === "employer") return <ForEmployers isDemo={user.isDemo} />;
  if (drafts.error) return <LoadFailed error={drafts.error} onRetry={() => void drafts.refetch()} />;
  if (!me || (user && !drafts.data)) {
    return (
      <Panel>
        <Loading what="your code" />
      </Panel>
    );
  }
  return <Editor problem={problem} drafts={drafts.data?.drafts ?? []} isSignedIn={user !== null} isDemo={user?.isDemo ?? false} />;
}

interface EditorProps {
  problem: ProblemDetails;
  drafts: { language: CodeLanguage; code: string }[];
  isSignedIn: boolean;
  isDemo: boolean;
}

function Editor({ problem, drafts, isSignedIn, isDemo }: EditorProps) {
  const { slug, languages } = problem;
  const [chatId, setChatId] = useState<string | null>(null);
  const [language, setLanguage] = useState<CodeLanguage>(() => {
    const wanted = [readDraft(`problem:${slug}:language`), drafts[0]?.language, "python"];
    return wanted.map((name) => languages.find((offered) => offered === name)).find(Boolean) ?? languages[0]!;
  });

  function choose(next: CodeLanguage) {
    saveDraft(`problem:${slug}:language`, next);
    setLanguage(next);
  }

  return (
    <>
      <Workspace
        // Every language has its own code and its own result.
        key={language}
        problem={problem}
        language={language}
        onLanguage={choose}
        saved={drafts.find((draft) => draft.language === language)?.code}
        isSignedIn={isSignedIn}
        below={(code) => isSignedIn && <HintPanel {...{ problem, language, code, isDemo, chatId }} onChat={setChatId} />}
      />
      {isSignedIn && <PastSubmissions problem={problem} />}
    </>
  );
}

interface WorkspaceProps {
  problem: ProblemDetails;
  language: CodeLanguage;
  onLanguage: (language: CodeLanguage) => void;
  saved: string | undefined;
  isSignedIn: boolean;
  /** What comes after the result and needs the code. */
  below: (code: string) => ReactNode;
}

/** Run gives only what the judge says, Submit also what it brought. */
const resultSchema = z.union([submissionResultSchema, judgeResultSchema]);

function Workspace({ problem, language, onLanguage, saved, isSignedIn, below }: WorkspaceProps) {
  const { slug, starters, languages } = problem;
  const starter = starters[language] ?? "";
  const draft = useDraft({ slug, language, starter, saved, isSignedIn });
  const { state, run, isBusy } = useRun(resultSchema);
  const refresh = useRefreshPractice();
  const editor = useRef<CodeEditorHandle>(null);
  const demoLink = useRef<HTMLAnchorElement>(null);

  async function start(what: "run" | "submissions") {
    if (!isSignedIn) return demoLink.current?.focus();
    await run(`/problems/${slug}/${what}`, solutionSchema, { language, code: draft.code });
    if (what === "submissions") await refresh();
  }

  return (
    <Panel aria-label="Your answer" className="space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <LanguageField languages={languages} value={language} onChange={onLanguage} />
        <Button variant="ghost" onClick={() => editor.current?.replace(starter)}>
          <RotateCcw aria-hidden /> Start again
        </Button>
      </div>
      <CodeEditor
        ref={editor}
        language={language}
        label={`Code in ${languageNames[language]}`}
        initialCode={draft.code}
        onChange={draft.change}
        onRun={() => void start("run")}
      />
      {isSignedIn && <DraftNote state={draft.state} />}
      <RunActions ref={demoLink}>
        <RunButton isBusy={isBusy} variant="outline" onClick={() => void start("run")}>
          Run the examples
        </RunButton>
        <RunButton isBusy={isBusy} onClick={() => void start("submissions")}>
          Submit
        </RunButton>
      </RunActions>
      <RunBox state={state} idle="The result appears here. Run the examples as often as you like, then submit.">
        {(result, isSaved) => (
          <>
            {"submissionId" in result && <Earned result={result} />}
            <JudgeReport
              result={result satisfies JudgeResult}
              isSaved={isSaved}
              language={language}
              describeInput={(input) => describeInput(problem, input)}
            />
          </>
        )}
      </RunBox>
      {below(draft.code)}
    </Panel>
  );
}

function DraftNote({ state }: { state: DraftState }) {
  if (state.status === "failed") {
    const reason = state.error instanceof ApiError ? Object.values(state.error.fields)[0] : undefined;
    return <p className="text-sm text-amber-300">Your code is not saved in your account yet. {reason ?? messageOf(state.error)}</p>;
  }
  const text = {
    clean: "Your code is saved while you write.",
    changed: "Saving your code",
    saved: "Your code is saved.",
  }[state.status];
  return <p className="text-sm text-muted-foreground">{text}</p>;
}

function Earned({ result: { verdict, xp, bonusXp, newLevel, newBadges, needsNewCode } }: { result: SubmissionResult }) {
  const { user } = useMe();
  if (verdict !== "accepted") return null;
  if (user?.role === "admin") {
    return (
      <Headline Icon={Trophy} tone="quiet" title="Solved">
        Admins get no points, because the leaderboard belongs to learners.
      </Headline>
    );
  }
  const reasons = [xp > 0 && `${xp} XP for solving the problem`, bonusXp > 0 && `${bonusXp} XP for the challenge of the week`];
  return (
    <>
      {xp + bonusXp === 0 ? (
        <Headline Icon={Trophy} tone="quiet" title="Solved again">
          You have the points for this problem already. They count once.
        </Headline>
      ) : (
        <Headline Icon={Trophy} tone="good" title={`+${xp + bonusXp} XP`}>
          {reasons.filter(Boolean).join(" and ")}
          {newLevel !== null && `. You have reached level ${newLevel}!`}
        </Headline>
      )}
      {needsNewCode && (
        <Headline Icon={CalendarClock} tone="warning" title="Today does not count for your streak yet">
          This code was accepted before, and other spaces or line breaks do not make it new. Solve the problem in another way, or{" "}
          <TextLink to="/practice?tab=recommended">pick another problem</TextLink>, and today counts.
        </Headline>
      )}
      {newBadges.map((badge) => (
        <Headline key={badge} Icon={badgeIcons[badge]} tone="good" title={`New badge: ${badgeInfo[badge].name}`}>
          <TextLink to={`/people/${user?.username}`}>See all your badges</TextLink>
        </Headline>
      ))}
    </>
  );
}

function ForEmployers({ isDemo }: { isDemo: boolean }) {
  const switchRole = useSwitchRole();
  return (
    <Panel aria-label="Your answer" className="space-y-4 p-4 sm:p-6">
      <h2 className="text-lg font-semibold">Only learners solve problems</h2>
      <p className="leading-7 text-gray-300">
        As an employer you can read every problem, so you know what learners practice. Points and solved problems belong to learners.
      </p>
      {isDemo && (
        <Button aria-disabled={switchRole.isPending} onClick={() => !switchRole.isPending && switchRole.mutate({ role: "learner" })}>
          Go on as a learner
        </Button>
      )}
      {switchRole.error && <p role="alert" className="text-sm text-compilex-red-light">{messageOf(switchRole.error)}</p>}
    </Panel>
  );
}
