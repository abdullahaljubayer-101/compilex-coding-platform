import { answerSchema, judgeResultSchema, languageNames, taskSchema, type TaskDetails } from "@compilex/shared";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { api, ApiError } from "@/api/client";
import { useMe } from "@/api/me";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading, Page } from "@/components/Page";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { CodeEditor, type CodeEditorHandle, type CodeLanguage } from "@/features/code/CodeEditor";
import { JudgeReport } from "@/features/code/JudgeReport";
import { LanguageField } from "@/features/code/LanguageField";
import { RunActions, RunButton } from "@/features/code/RunActions";
import { Printed, RunBox } from "@/features/code/RunBox";
import { useRun } from "@/features/code/use-run";
import { readDraft, saveDraft } from "@/lib/drafts";

export default function TaskPage() {
  const { slug = "" } = useParams();
  const { data, error, refetch } = useQuery({
    queryKey: ["task", slug],
    queryFn: () => api.get(`/tasks/${encodeURIComponent(slug)}`, taskSchema),
  });
  const isUnknown = error instanceof ApiError && error.code === "not_found";

  return (
    <Page title={data?.title ?? "Task"}>
      <div className="mx-auto max-w-7xl">
        <TextLink to="/compiler" className="mb-6 inline-flex items-center gap-2 text-sm">
          <ArrowLeft className="size-4" aria-hidden /> Compiler
        </TextLink>
        {data && <Task key={data.slug} task={data} />}
        {!data && !error && <Loading what="the task" />}
        {isUnknown && <UnknownTask />}
        {!data && error && !isUnknown && <LoadFailed error={error} onRetry={() => void refetch()} />}
      </div>
    </Page>
  );
}

function Task({ task }: { task: TaskDetails }) {
  const { title, statement, examples, hiddenTests, languages } = task;
  const [language, setLanguage] = useState<CodeLanguage>(languages.includes("python") ? "python" : languages[0]!);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <Panel className="space-y-5 p-4 sm:p-6">
        <h1 className="text-2xl font-bold text-balance md:text-3xl">{title}</h1>
        <div className="space-y-3 leading-7">
          {statement.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        {examples.map(({ input, expected }, index) => (
          <div key={input} className="space-y-3 border-t border-compilex-gray-dark pt-4">
            <h2 className="font-semibold">Example {index + 1}</h2>
            <Printed title={`Input of example ${index + 1}`} text={input} />
            <Printed title={`Right output of example ${index + 1}`} text={expected} />
          </div>
        ))}
        <p className="border-t border-compilex-gray-dark pt-4 text-sm text-muted-foreground">
          {hiddenTests} more tests are hidden. Submit runs them too, and shows only whether your answer passed.
        </p>
      </Panel>
      {/* Every language has its own code and its own result. */}
      <Workspace key={language} task={task} language={language} onLanguage={setLanguage} />
    </div>
  );
}

interface WorkspaceProps {
  task: TaskDetails;
  language: CodeLanguage;
  onLanguage: (language: CodeLanguage) => void;
}

function Workspace({ task: { slug, languages, starters }, language, onLanguage }: WorkspaceProps) {
  const { user } = useMe();
  const { state, run, isBusy } = useRun(judgeResultSchema);
  const draft = `task:${slug}:${language}`;
  const starter = starters[language] ?? "";
  const [code, setCode] = useState(() => readDraft(draft) ?? starter);
  const editor = useRef<CodeEditorHandle>(null);
  const demoLink = useRef<HTMLAnchorElement>(null);

  function start(mode: "run" | "submit") {
    if (user) void run(`/tasks/${slug}/${mode}`, answerSchema, { language, code });
    else demoLink.current?.focus();
  }

  return (
    <Panel className="space-y-5 p-4 sm:p-6">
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
        initialCode={code}
        onChange={(next) => {
          setCode(next);
          saveDraft(draft, next);
        }}
        onRun={() => start("run")}
      />
      <RunActions ref={demoLink}>
        <RunButton isBusy={isBusy} variant="outline" onClick={() => start("run")}>
          Run the examples
        </RunButton>
        <RunButton isBusy={isBusy} onClick={() => start("submit")}>
          Submit
        </RunButton>
      </RunActions>
      <RunBox state={state} idle="The result appears here. Run the examples as often as you like, then submit.">
        {(result, isSaved) => <JudgeReport result={result} isSaved={isSaved} language={language} />}
      </RunBox>
    </Panel>
  );
}

function UnknownTask() {
  return (
    <div className="space-y-4 py-16 text-center">
      <h1 className="text-3xl font-bold text-balance">This task does not exist</h1>
      <Button asChild>
        <Link to="/compiler">Go to the compiler</Link>
      </Button>
    </div>
  );
}
