import { languageNames, languages, languageSchema, runCodeSchema, runResultSchema, type Language } from "@compilex/shared";
import { RotateCcw } from "lucide-react";
import { useRef, useState } from "react";
import { useMe } from "@/api/me";
import { TextField } from "@/components/Field";
import { Page, PageHeading } from "@/components/Page";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { CodeEditor, type CodeEditorHandle } from "@/features/code/CodeEditor";
import { LanguageField } from "@/features/code/LanguageField";
import { RunActions, RunButton } from "@/features/code/RunActions";
import { RunBox } from "@/features/code/RunBox";
import { useRun } from "@/features/code/use-run";
import { readDraft, saveDraft } from "@/lib/drafts";
import { RunReport } from "./RunReport";
import { NextStep } from "./NextStep";
import { starterInput, starters } from "./starters";

export default function CompilerPage() {
  const [language, setLanguage] = useState<Language>(() => languageSchema.catch("python").parse(readDraft("compiler:language")));

  return (
    <Page title="Compiler">
      <div className="mx-auto max-w-7xl">
        <PageHeading title="Compiler">
          Write a program, give it some input and see what it prints. Every run gets a new, closed machine without internet.
        </PageHeading>
        <Program
          // Every language has its own code and its own result.
          key={language}
          language={language}
          onLanguage={(next) => {
            saveDraft("compiler:language", next);
            setLanguage(next);
          }}
        />
        <NextStep />
      </div>
    </Page>
  );
}

function Program({ language, onLanguage }: { language: Language; onLanguage: (language: Language) => void }) {
  const { user } = useMe();
  const { state, run, isBusy } = useRun(runResultSchema);
  const draft = `compiler:${language}`;
  const [code, setCode] = useState(() => readDraft(draft) ?? starters[language]);
  const [input, setInput] = useState(() => readDraft("compiler:input") ?? starterInput);
  const editor = useRef<CodeEditorHandle>(null);
  const demoLink = useRef<HTMLAnchorElement>(null);

  function start() {
    if (user) void run("/compiler/run", runCodeSchema, { language, code, input });
    else demoLink.current?.focus();
  }

  return (
    <div className="grid items-start gap-6 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Panel className="space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <LanguageField languages={languages} value={language} onChange={(next) => onLanguage(languageSchema.parse(next))} />
          <Button variant="ghost" onClick={() => editor.current?.replace(starters[language])}>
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
          onRun={start}
        />
      </Panel>
      <Panel className="space-y-5 p-4 sm:p-6">
        <TextField
          name="input"
          label="Input"
          hint="What the program reads from its standard input."
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            saveDraft("compiler:input", event.target.value);
          }}
          rows={3}
          spellCheck={false}
          className="font-mono"
        />
        <RunActions ref={demoLink}>
          <RunButton isBusy={isBusy} onClick={start}>
            Run
          </RunButton>
        </RunActions>
        <RunBox state={state} idle="The output appears here after you press Run.">
          {(result) => <RunReport result={result} language={language} code={code} />}
        </RunBox>
      </Panel>
    </div>
  );
}
