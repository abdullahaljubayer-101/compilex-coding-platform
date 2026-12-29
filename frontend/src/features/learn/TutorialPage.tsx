import type { TutorialDetails } from "@compilex/shared";
import { ArrowLeft, Clock } from "lucide-react";
import { Navigate, useParams } from "react-router";
import { ApiError } from "@/api/client";
import { useLearning, useTutorial } from "@/api/learning";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading, Page } from "@/components/Page";
import { RichText } from "@/components/RichText";
import { TextLink } from "@/components/TextLink";
import { Panel } from "@/components/ui/panel";
import { Tags } from "./labels";
import { NotFoundHere } from "./NotFoundHere";
import { SaveButton } from "./SaveButton";
import { Sections } from "./Sections";
import { TryIt } from "./TryIt";

export default function TutorialPage() {
  const { slug = "" } = useParams();
  return /^[1-6]$/.test(slug) ? <OldAddress number={Number(slug)} /> : <CurrentAddress slug={slug} />;
}

/** The first version of the site had numbers as addresses. */
function OldAddress({ number }: { number: number }) {
  const { data, error, refetch } = useLearning();
  const tutorial = data?.tutorials[number - 1];
  if (tutorial) return <Navigate to={`/learn/tutorial/${tutorial.slug}`} replace />;
  return (
    <Page title="Tutorial">
      {error ? <LoadFailed error={error} onRetry={() => void refetch()} /> : <Loading what="the tutorial" />}
    </Page>
  );
}

function CurrentAddress({ slug }: { slug: string }) {
  const { data, error, refetch } = useTutorial(slug);
  const isUnknown = error instanceof ApiError && error.code === "not_found";
  return (
    <Page title={data?.title ?? "Tutorial"}>
      <div className="mx-auto max-w-3xl">
        <TextLink to="/learn?tab=tutorials" className="mb-6 inline-flex items-center gap-2 text-sm">
          <ArrowLeft className="size-4" aria-hidden /> Tutorials
        </TextLink>
        {data && (
          <div className="space-y-6">
            <Tutorial tutorial={data} />
            <TryIt practice={data.practice} watch={[]} />
          </div>
        )}
        {!data && !error && <Loading what="the tutorial" />}
        {!data && isUnknown && <NotFoundHere what="tutorial" />}
        {!data && error && !isUnknown && <LoadFailed error={error} onRetry={() => void refetch()} />}
      </div>
    </Page>
  );
}

const Tutorial = ({ tutorial }: { tutorial: TutorialDetails }) => (
  <article>
    <Panel className="space-y-8">
      <header className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <h1 className="min-w-0 text-2xl font-bold text-balance md:text-3xl">{tutorial.title}</h1>
          <SaveButton type="tutorial" item={tutorial} />
        </div>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Clock className="size-4" aria-hidden /> About {tutorial.minutes} minutes to read, and more to build it
        </p>
        <Tags tags={tutorial.tags} />
      </header>
      <Before tutorial={tutorial} />
      <Sections sections={tutorial.sections} />
    </Panel>
  </article>
);

/** Everything that somebody wants to know before the first step. */
const Before = ({ tutorial: { result, needs, versions, writtenIn } }: { tutorial: TutorialDetails }) => (
  <dl className="space-y-5 rounded-md bg-black/25 p-4 leading-7 sm:p-5">
    <div className="space-y-1">
      <dt className="font-semibold">What you will have</dt>
      <dd className="text-gray-200">
        <RichText paragraphs={[result]} />
      </dd>
    </div>
    <div className="space-y-1">
      <dt className="font-semibold">What you need</dt>
      <dd className="text-gray-200">
        <RichText paragraphs={needs.map((need) => `- ${need}`)} />
      </dd>
    </div>
    <div className="space-y-1">
      <dt className="font-semibold">Versions</dt>
      <dd className="text-gray-200">
        Written in {writtenIn} with {versions.map(({ name, version }) => `${name} ${version}`).join(", ")}.
      </dd>
    </div>
  </dl>
);
