import { Link } from "react-router";
import { useMe } from "@/api/me";
import { Button } from "@/components/ui/button";
import { DemoRoles } from "@/features/demo/DemoRoles";
import { homeOf } from "@/lib/roles";

const story = [
  { who: "The employer", does: "posts a job." },
  { who: "The admin", does: "reads it and says yes." },
  { who: "The learner", does: "applies with a CV." },
  { who: "The employer", does: "answers, and the learner sees it." },
];

/** The demo, with the one thing that is special about it: a visitor plays all sides. */
export function ThreeSides() {
  const { user } = useMe();
  return (
    <section aria-labelledby="sides" className="border-t border-compilex-gray-dark bg-compilex-dark-lighter px-4 py-20 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-x-16 gap-y-12 lg:grid-cols-2 lg:items-center">
        <div>
          <h2 id="sides" className="text-4xl tracking-tighter text-balance sm:text-5xl">
            One story, and you play every side
          </h2>
          <ol className="mt-10 space-y-5 text-lg">
            {story.map(({ who, does }, index) => (
              <li key={does} className="flex gap-5">
                <span className="font-mono text-compilex-red-light" aria-hidden>
                  {index + 1}
                </span>
                <span className="text-gray-300">
                  <strong className="font-semibold text-white">{who}</strong> {does}
                </span>
              </li>
            ))}
          </ol>
        </div>
        {user ? (
          <div className="space-y-6">
            <p className="text-lg leading-8 text-gray-300">
              {user.isDemo ? "You are in the demo now. The bar at the end of the screen switches the role." : "You are signed in. Your first page has a list with first steps."}
            </p>
            <Button asChild>
              <Link to={homeOf[user.role]}>Go to your first page</Link>
            </Button>
          </div>
        ) : (
          <div>
            <h3 className="text-xl">Try the demo as</h3>
            <p className="mt-2 mb-6 text-muted-foreground">One click, no account and no email. You get your own copy of everything, and it is deleted after a day.</p>
            <DemoRoles next="/" />
          </div>
        )}
      </div>
    </section>
  );
}
