import { exampleCompany, type ChatMessage } from "@compilex/shared";
import { Bot, UserRound } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { Markdown } from "./Markdown";

export type ShownMessage = Pick<ChatMessage, "id" | "role" | "text" | "company" | "isCut">;

interface ConversationProps {
  label: string;
  messages: ShownMessage[];
  /** The answer that has just come. It gets the focus, so a screen reader reads it and the keyboard goes on from there. */
  newest?: string | null;
}

/** Questions and answers, one below the other. */
export const Conversation = ({ label, messages, newest }: ConversationProps) => (
  <ol aria-label={label} className="space-y-6">
    {messages.map((message) => (
      <Message key={message.id} message={message} isNewest={message.id === newest} />
    ))}
  </ol>
);

function Message({ message: { role, text, company, isCut }, isNewest }: { message: ShownMessage; isNewest: boolean }) {
  const element = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (isNewest) element.current?.focus();
  }, [isNewest]);
  const isAnswer = role === "assistant";
  const Icon = isAnswer ? Bot : UserRound;
  return (
    <li
      ref={element}
      tabIndex={-1}
      className={cn("scroll-mt-24 rounded-lg border p-4 outline-hidden", isAnswer ? "border-compilex-gray-light bg-compilex-dark" : "border-transparent bg-compilex-gray-dark/50")}
    >
      <p className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-300">
        <Icon className={cn("size-4 shrink-0", isAnswer && "text-compilex-red-light")} aria-hidden />
        {isAnswer ? "Assistant" : "You"}
      </p>
      <Markdown text={text} />
      {isCut && <p className="mt-4 text-sm text-amber-300">The answer was too long and stops here. Ask for the rest if you need it.</p>}
      {isAnswer && (
        <p className="mt-4 text-sm text-muted-foreground">
          {company === exampleCompany ? "An example, written by us and not by an AI" : `Answered by ${company}. It can be wrong, so check it.`}
        </p>
      )}
    </li>
  );
}
