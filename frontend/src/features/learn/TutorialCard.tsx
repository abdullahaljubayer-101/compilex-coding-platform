import type { TutorialSummary } from "@compilex/shared";
import { Clock } from "lucide-react";
import { Link } from "react-router";
import { Tags } from "./labels";
import { SaveButton } from "./SaveButton";

export const TutorialCard = ({ tutorial }: { tutorial: TutorialSummary }) => (
  <li className="relative flex flex-col gap-4 rounded-xl border border-compilex-gray-dark bg-compilex-dark-lighter p-5 transition-colors focus-within:border-compilex-red-light hover:border-compilex-red-light">
    <div className="flex items-start justify-between gap-3">
      <h3 className="min-w-0 text-lg leading-7 font-semibold">
        {/* The link covers the whole card. The button for saving lies above it. */}
        <Link
          to={`/learn/tutorial/${tutorial.slug}`}
          className="rounded-sm text-white after:absolute after:inset-0 after:rounded-xl focus-visible:outline-hidden focus-visible:after:ring-2 focus-visible:after:ring-ring"
        >
          {tutorial.title}
        </Link>
      </h3>
      <div className="relative -mt-1.5 -mr-2 shrink-0">
        <SaveButton type="tutorial" item={tutorial} />
      </div>
    </div>
    <p className="flex-1 text-gray-300">{tutorial.summary}</p>
    <Tags tags={tutorial.tags} />
    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <Clock className="size-4" aria-hidden /> About {tutorial.minutes} minutes to read
    </p>
  </li>
);
