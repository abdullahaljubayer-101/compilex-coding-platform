import { ArrowLeft } from "lucide-react";
import { Link, Navigate, useParams } from "react-router";
import { useLearning } from "@/api/learning";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading, Page } from "@/components/Page";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { NotReadyLabel, Tags } from "./labels";
import { NotFoundHere } from "./NotFoundHere";

/** Tells honestly that a tutorial is only a plan so far. */
export default function TutorialPage() {
  const { slug = "" } = useParams();
  const { data, error, refetch } = useLearning();
  const tutorial = data?.tutorials.find((known) => known.slug === slug);
  // The first version of the site had numbers as addresses.
  const oldNumber = /^[1-6]$/.test(slug) ? data?.tutorials[Number(slug) - 1] : undefined;
  if (oldNumber) return <Navigate to={`/learn/tutorial/${oldNumber.slug}`} replace />;

  return (
    <Page title={tutorial?.title ?? "Tutorial"}>
      <div className="mx-auto max-w-3xl">
        <TextLink to="/learn?tab=tutorials" className="mb-6 inline-flex items-center gap-2 text-sm">
          <ArrowLeft className="size-4" aria-hidden /> Tutorials
        </TextLink>
        {!data && !error && <Loading what="the tutorial" />}
        {!data && error && <LoadFailed error={error} onRetry={() => void refetch()} />}
        {data && !tutorial && <NotFoundHere what="tutorial" />}
        {tutorial && (
          <Panel className="space-y-5">
            <NotReadyLabel />
            <h1 className="text-2xl font-bold text-balance md:text-3xl">{tutorial.title}</h1>
            <p className="leading-7 text-gray-300">{tutorial.summary}</p>
            <Tags tags={tutorial.tags} />
            <p className="border-t border-compilex-gray-dark pt-5 leading-7">
              Nobody has written this tutorial yet, so there is nothing to read here. The first courses are ready: they have whole lessons, with
              examples and a quiz for each one.
            </p>
            <Button asChild>
              <Link to="/learn?tab=courses">See the courses</Link>
            </Button>
          </Panel>
        )}
      </div>
    </Page>
  );
}
