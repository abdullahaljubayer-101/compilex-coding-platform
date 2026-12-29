import { exampleChats, exampleCompany, maxMessagesPerChat, type AssistantStatus } from "@compilex/shared";
import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { ApiError } from "@/api/client";
import { useAssistantStatus, useChat } from "@/api/assistant";
import { useMe } from "@/api/me";
import type { SignedInUser } from "@/app/SignedInPage";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading, Page, PageHeading } from "@/components/Page";
import { Tabs } from "@/components/Tabs";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { withNext } from "@/lib/next-path";
import { Agreement } from "./Agreement";
import { Availability } from "./Availability";
import { ChatList } from "./ChatList";
import { Conversation } from "./Conversation";
import { QuestionForm, type Given, type PageTask } from "./QuestionForm";

const tasks = [
  { id: "chat", label: "Ask a question" },
  { id: "explain", label: "Explain an error" },
  { id: "review", label: "Review my code" },
  { id: "convert", label: "Convert code" },
] as const satisfies { id: PageTask; label: string }[];

export default function AssistantPage() {
  const { me, user, error, retry } = useMe();
  return (
    <Page title="Assistant">
      <div className="mx-auto max-w-7xl">
        <PageHeading title="Assistant">
          Ask an AI about your code. It explains errors, reviews your code and writes it in another language. It is free, with a limit for each day.
        </PageHeading>
        {error && !me && <LoadFailed error={error} onRetry={() => void retry()} />}
        {!error && !me && <Loading what="the assistant" />}
        {me && !user && <ForGuests isHalfSignedIn={me.state === "second_step"} />}
        {user && <ForUsers key={user.username} user={user} />}
      </div>
    </Page>
  );
}

function ForGuests({ isHalfSignedIn }: { isHalfSignedIn: boolean }) {
  const location = useLocation();
  return (
    <div className="max-w-3xl space-y-8">
      <Panel aria-label="Try it" className="space-y-4 sm:p-6">
        <p className="leading-7">
          {isHalfSignedIn ? "Finish the sign-in to ask your own question." : "You need no account to try it: the demo opens with one click."}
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
      </Panel>
      <Example />
    </div>
  );
}

function ForUsers({ user }: { user: SignedInUser }) {
  const { data: status, error, refetch } = useAssistantStatus();
  const [params, setParams] = useSearchParams();
  const chatId = params.get("chat");
  const showStart = () => setParams({}, { replace: true });

  if (error && !status) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!status) return <Loading what="the assistant" />;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="space-y-6">
        {!status.hasAgreed && <Agreement isDemo={user.isDemo} />}
        {chatId ? <OpenChat key={chatId} id={chatId} status={status} /> : <Start status={status} />}
      </div>
      <ChatList current={chatId} onDelete={(id) => id === chatId && showStart()} />
    </div>
  );
}

const ideas = [
  "What is the difference between a list and a tuple in Python?",
  "When is a hash map faster than a sorted list?",
  "How do I read Big O notation?",
];

/** A new chat. Another page can bring an error or code along. */
function Start({ status }: { status: AssistantStatus }) {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const [idea, setIdea] = useState<string>();
  const task = tasks.find(({ id }) => id === params.get("task"))?.id ?? "chat";
  const given = (location.state as Given | null) ?? {};
  return (
    <>
      {status.hasAgreed && (
        <Panel aria-label="New chat" className="space-y-6 p-4 sm:p-6">
          <Tabs label="What can the assistant do for you?" tabs={tasks} current={task} onChoose={(task) => setParams({ task }, { replace: true, state: location.state as unknown })} />
          <QuestionForm
            key={`${task} ${idea}`}
            task={task}
            given={task === "chat" ? { text: idea } : given}
            isOff={status.state !== "ready"}
            onAnswer={({ chat, messages }) => setParams({ chat: chat.id }, { state: { newest: messages.at(-1)!.id } })}
          />
          {task === "chat" && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">No idea what to ask? Take one of these:</p>
              <ul className="flex flex-wrap gap-2">
                {ideas.map((text) => (
                  <li key={text}>
                    <Button variant="outline" size="sm" className="h-auto py-2 text-left whitespace-normal" onClick={() => setIdea(text)}>
                      {text}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Availability status={status} />
        </Panel>
      )}
      {!status.hasAgreed && status.state !== "ready" && <Availability status={status} />}
      <Example />
    </>
  );
}

function OpenChat({ id, status }: { id: string; status: AssistantStatus }) {
  const { data, error, refetch } = useChat(id);
  // The first answer comes from the page before. A chat that somebody opens has none and starts at its beginning.
  const location = useLocation();
  const [newest, setNewest] = useState((location.state as { newest?: string } | null)?.newest);

  if (error instanceof ApiError && error.code === "not_found") {
    return (
      <Panel className="space-y-4">
        <h2 className="text-xl font-semibold">This chat does not exist</h2>
        <p className="text-muted-foreground">Maybe it was deleted, or it belongs to somebody else.</p>
        <TextLink to="/assistant">Start a new chat</TextLink>
      </Panel>
    );
  }
  if (error && !data) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading what="the chat" />;
  const isFull = data.messages.length >= maxMessagesPerChat;
  return (
    <Panel aria-labelledby="chat-title" className="space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h2 id="chat-title" className="text-xl font-semibold wrap-anywhere">
            {data.title}
          </h2>
          {data.problem && (
            <p className="text-sm text-muted-foreground">
              Hints for <TextLink to={`/practice/problem/${data.problem.slug}`}>{data.problem.title}</TextLink>. The assistant does not write the solution here.
            </p>
          )}
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/assistant">New chat</Link>
        </Button>
      </div>
      <Conversation label="Conversation" messages={data.messages} newest={newest} />
      <div className="space-y-4 border-t border-compilex-gray-dark pt-6">
        {isFull && <p className="text-muted-foreground">This chat is long enough. Please start a new one.</p>}
        {!isFull && status.hasAgreed && (
          <QuestionForm key={data.messages.length} task="chat" chatId={id} isOff={status.state !== "ready"} onAnswer={({ messages }) => setNewest(messages.at(-1)!.id)} />
        )}
        {status.hasAgreed && <Availability status={status} />}
      </div>
    </Panel>
  );
}

/** So nobody sees an empty page, and everybody knows what to expect. */
function Example() {
  const { question, answer } = exampleChats[0]!;
  return (
    <section aria-labelledby="example" className="space-y-4">
      <h2 id="example" className="text-xl font-semibold">
        What an answer looks like
      </h2>
      <Conversation
        label="Example"
        messages={[
          { id: "question", role: "user", text: question, company: null, isCut: false },
          { id: "answer", role: "assistant", text: answer, company: exampleCompany, isCut: false },
        ]}
      />
    </section>
  );
}
