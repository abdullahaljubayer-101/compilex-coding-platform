import {
  answerSchema,
  languageNames,
  languages,
  questionSchema,
  type Answered,
  type AssistantTask,
} from "@compilex/shared";
import { LoaderCircle, Send } from "lucide-react";
import type { ReactNode } from "react";
import { useAsk } from "@/api/assistant";
import { TextField } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { SelectField } from "@/components/SelectField";
import { Button } from "@/components/ui/button";
import { useForm } from "@/lib/use-form";

export type PageTask = Exclude<AssistantTask, "hint">;

/** What another page has put into the form already. */
export interface Given {
  text?: string;
  language?: string;
  code?: string;
  error?: string;
}

interface QuestionFormProps {
  task: PageTask;
  given?: Given;
  /** Goes on in this chat. */
  chatId?: string;
  /** No answers right now. The page says why, so the form does not repeat it. */
  isOff: boolean;
  onAnswer: (answered: Answered) => void;
}

const codeNames = Object.fromEntries(answerSchema.shape.language.options.map((language) => [language, languageNames[language]]));
const programNames = Object.fromEntries(languages.map((language) => [language, languageNames[language]]));

export function QuestionForm({ task, given = {}, chatId, isOff, onAnswer }: QuestionFormProps) {
  const ask = useAsk();
  const { form, errors, message, isBusy } = useForm({
    schema: questionSchema,
    read: (data) => ({ ...Object.fromEntries(data), task, chatId }),
    submit: async (question) => onAnswer(await ask.mutateAsync(question)),
  });

  const text = (label: string, hint?: string, rows = 3) => (
    <TextField name="text" label={label} hint={hint} rows={rows} defaultValue={given.text} error={errors["text"]} />
  );
  const code = (
    <TextField
      name="code"
      label="Your code"
      rows={10}
      spellCheck={false}
      autoCapitalize="off"
      autoComplete="off"
      className="font-mono"
      defaultValue={given.code}
      error={errors["code"]}
    />
  );
  const language = (name: "language" | "to", label: string, options: Record<string, string>, first: string) => (
    <SelectField name={name} label={label} options={options} defaultValue={first} error={errors[name]} className="sm:w-48" />
  );
  const [from, first] = [given.language ?? "python", task === "convert" ? programNames : codeNames];

  const fields: Record<PageTask, ReactNode> = {
    chat: chatId ? text("Your next question") : text("Your question", "Ask about code, an algorithm or an idea that is not clear.", 4),
    explain: (
      <>
        {language("language", "Language", codeNames, from)}
        <TextField
          name="error"
          label="The error message"
          rows={4}
          spellCheck={false}
          className="font-mono"
          defaultValue={given.error}
          error={errors["error"]}
        />
        {code}
      </>
    ),
    review: (
      <>
        {language("language", "Language", codeNames, from)}
        {code}
        {text("What do you want to know? (optional)")}
      </>
    ),
    convert: (
      <>
        <div className="grid gap-4 sm:flex sm:gap-6">
          {language("language", "From", first, from in programNames ? from : "python")}
          {language("to", "To", programNames, from === "javascript" ? "python" : "javascript")}
        </div>
        {code}
      </>
    ),
  };

  return (
    <form {...form} className="space-y-5">
      {fields[task]}
      {message && !isOff && <Notice kind="error">{message}</Notice>}
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={isOff} aria-disabled={isBusy} className="aria-disabled:opacity-50">
          {isBusy ? <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden /> : <Send aria-hidden />} {buttons[task]}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {isBusy && "The assistant is writing. This can take a few seconds."}
        </p>
      </div>
    </form>
  );
}

const buttons: Record<PageTask, string> = { chat: "Ask", explain: "Explain it", review: "Review it", convert: "Convert it" };
