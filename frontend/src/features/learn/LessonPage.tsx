import type { LessonDetails } from "@compilex/shared";
import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import { Link, useParams } from "react-router";
import { ApiError } from "@/api/client";
import { useLesson } from "@/api/learning";
import { useMe } from "@/api/me";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading, Page } from "@/components/Page";
import { RichText } from "@/components/RichText";
import { TextLink } from "@/components/TextLink";
import { Panel } from "@/components/ui/panel";
import { Example } from "./CodeBlock";
import { lessonPath } from "./describe";
import { PassedMark } from "./labels";
import { NotFoundHere } from "./NotFoundHere";
import { Quiz } from "./Quiz";
import { TryIt } from "./TryIt";

export default function LessonPage() {
  const { slug = "", lesson = "" } = useParams();
  const { data, error, refetch } = useLesson(slug, lesson);
  const { user } = useMe();
  const isUnknown = error instanceof ApiError && error.code === "not_found";
  return (
    <Page title={data?.title ?? "Lesson"}>
      <div className="mx-auto max-w-3xl">
        <TextLink to={isUnknown ? "/learn?tab=courses" : `/learn/course/${slug}`} className="mb-6 inline-flex items-center gap-2 text-sm">
          <ArrowLeft className="size-4 shrink-0" aria-hidden /> {data?.course.title ?? (isUnknown ? "Courses" : "The course")}
        </TextLink>
        {data && (
          <div className="space-y-6">
            <Lesson lesson={data} />
            {/* Another lesson has other questions, and another person has other answers. */}
            <Quiz key={`${data.course.slug} ${data.slug} ${user?.username ?? ""}`} lesson={data} />
            <TryIt {...data} />
            <Neighbors lesson={data} />
          </div>
        )}
        {!data && !error && <Loading what="the lesson" />}
        {!data && isUnknown && <NotFoundHere what="lesson" />}
        {!data && error && !isUnknown && <LoadFailed error={error} onRetry={() => void refetch()} />}
      </div>
    </Page>
  );
}

function Lesson({ lesson: { title, number, of, minutes, passed, sections } }: { lesson: LessonDetails }) {
  // They count through the whole lesson, so each one has a name of its own.
  const examples = sections.flatMap(({ content }) => content.filter((part) => typeof part !== "string"));
  return (
    <article>
      <Panel className="space-y-8">
        <header className="space-y-3">
          <h1 className="text-2xl font-bold text-balance md:text-3xl">{title}</h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <span>
              Lesson {number} of {of}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="size-4" aria-hidden /> About {minutes} minutes
            </span>
            {passed && <PassedMark passed={passed} />}
          </div>
        </header>
        {sections.map(({ title, content }) => (
          <section key={title} className="space-y-4 leading-7">
            <h2 className="text-xl font-semibold">{title}</h2>
            {toBlocks(content).map((block, index) =>
              Array.isArray(block) ? (
                <div key={index} className="space-y-4">
                  <RichText paragraphs={block} />
                </div>
              ) : (
                <Example key={index} example={block} number={examples.indexOf(block) + 1} />
              ),
            )}
          </section>
        ))}
      </Panel>
    </article>
  );
}

type Content = LessonDetails["sections"][number]["content"];

/** Puts texts that follow each other together, so the lines of a list become one list. */
function toBlocks(content: Content): (string[] | Exclude<Content[number], string>)[] {
  const blocks: (string[] | Exclude<Content[number], string>)[] = [];
  for (const part of content) {
    const last = blocks.at(-1);
    if (typeof part !== "string") blocks.push(part);
    else if (Array.isArray(last)) last.push(part);
    else blocks.push([part]);
  }
  return blocks;
}

const neighbor =
  "flex min-w-0 items-center gap-3 rounded-lg border border-compilex-gray-dark bg-compilex-dark-lighter p-4 hover:border-compilex-red-light focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden";

const Neighbors = ({ lesson: { course, previous, following } }: { lesson: LessonDetails }) => (
  <nav aria-label="Other lessons" className="grid gap-3 sm:grid-cols-2">
    {previous && (
      <Link to={lessonPath(course.slug, previous.slug)} className={neighbor}>
        <ArrowLeft className="size-4 shrink-0" aria-hidden />
        <span className="min-w-0">
          <span className="block text-sm text-muted-foreground">Lesson before</span>
          {previous.title}
        </span>
      </Link>
    )}
    {following && (
      <Link to={lessonPath(course.slug, following.slug)} className={`${neighbor} justify-end text-right sm:col-start-2`}>
        <span className="min-w-0">
          <span className="block text-sm text-muted-foreground">Next lesson</span>
          {following.title}
        </span>
        <ArrowRight className="size-4 shrink-0" aria-hidden />
      </Link>
    )}
  </nav>
);
