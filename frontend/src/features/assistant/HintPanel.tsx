import { questionSchema, type ProblemDetails } from "@compilex/shared";
import { Bot, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { useAsk, useAssistantStatus, useChat } from "@/api/assistant";
import { TextField } from "@/components/Field";
import { LoadFailed } from "@/components/LoadFailed";
import { Notice } from "@/components/Notice";
import { Loading } from "@/components/Page";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import type { CodeLanguage } from "@/features/code/CodeEditor";
import { useForm } from "@/lib/use-form";
import { useInPlace } from "@/lib/use-in-place";
import { Agreement } from "./Agreement";
import { Availability } from "./Availability";
import { Conversation } from "./Conversation";

interface HintPanelProps {
  problem: Pick<ProblemDetails, "slug" | "title">;
  language: CodeLanguage;
  code: string;
  isDemo: boolean;
  /** The chat about this problem, as soon as there is one. It stays when the language changes. */
  chatId: string | null;
  onChat: (id: string) => void;
}

/** Hints for a problem, next to the own code. */
export function HintPanel({ chatId, ...props }: HintPanelProps) {
  const { isOpen, button } = useInPlace();
  return (
    <section aria-labelledby="assistant" className="space-y-4 border-t border-compilex-gray-dark pt-5">
      <h2 id="assistant" className="flex items-center gap-2 font-semibold">
        <Bot className="size-5 text-compilex-red-light" aria-hidden /> Assistant
      </h2>
      {isOpen || chatId ? (
        <Hints chatId={chatId} {...props} />
      ) : (
        <>
          <p className="text-sm leading-6 text-gray-300">An AI looks at your code and gives you a hint. It does not write the solution.</p>
          <Button variant="outline" {...button}>
            Ask for a hint
          </Button>
        </>
      )}
    </section>
  );
}

function Hints({ problem, language, code, isDemo, chatId, onChat }: HintPanelProps) {
  const { data: status, error, refetch } = useAssistantStatus();
  const { data: chat } = useChat(chatId);
  const hints = chat?.messages.filter(({ role }) => role === "assistant") ?? [];
  const ask = useAsk();
  const [newest, setNewest] = useState<string>();
  const { form, errors, message, isBusy } = useForm({
    schema: questionSchema,
    read: (data) => ({ task: "hint", problem: problem.slug, language, code: code.trim() ? code : "", text: data.get("text") ?? "", chatId: chatId ?? undefined }),
    submit: async (question) => {
      const answered = await ask.mutateAsync(question);
      setNewest(answered.messages.at(-1)!.id);
      onChat(answered.chat.id);
    },
  });

  if (error && !status) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!status) return <Loading what="the assistant" />;
  if (!status.hasAgreed) return <Agreement isDemo={isDemo} Heading="h3" />;
  return (
    <>
      {hints.length > 0 && <Conversation label="Hints" messages={hints} newest={newest} />}
      <form key={hints.length} {...form} className="space-y-4">
        <TextField
          name="text"
          label="What are you stuck on? (optional)"
          hint="Your code goes along with it."
          rows={2}
          error={errors["text"] ?? errors["code"]}
        />
        {message && status.state === "ready" && <Notice kind="error">{message}</Notice>}
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" variant="outline" disabled={status.state !== "ready"} aria-disabled={isBusy} className="aria-disabled:opacity-50">
            {isBusy && <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden />}
            {hints.length === 0 ? "Give me a hint" : "Give me another hint"}
          </Button>
          {chatId && <TextLink to={`/assistant?chat=${chatId}`}>Open the whole chat</TextLink>}
          <p role="status" className="text-sm text-muted-foreground">
            {isBusy && "The assistant is reading your code."}
          </p>
        </div>
      </form>
      <Availability status={status} />
    </>
  );
}
