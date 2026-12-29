import { ArrowRight, Check } from "lucide-react";
import { Link } from "react-router";

/** What the site does. A browser test compares the numbers with the content, so nothing here gets untrue. */
const parts = [
  { to: "/practice", title: "Judges your code", text: "30 problems from real work, easy to hard. Some tests stay hidden, so guessing does not help." },
  { to: "/compiler", title: "Runs what you write", text: "Python, JavaScript, Java, C and C++, with your own input. Each run gets a closed machine that is thrown away afterwards." },
  { to: "/learn", title: "Teaches the why", text: "6 courses with 30 short lessons and a quiz after each one, and 6 tutorials that you build step by step." },
  { to: "/visualizer", title: "Shows what happens", text: "Watch 6 algorithms at work, one step at a time, forward and back, with numbers that you choose." },
  { to: "/assistant", title: "Helps without spoiling", text: "The assistant explains errors, looks at your code and gives hints. Next to a problem, it is told to keep the solution to itself." },
  { to: "/leaderboard", title: "Keeps the score", text: "Levels, day streaks and 8 badges. The boards show the sample people too, so you never climb alone." },
  { to: "/jobs", title: "Leads to a job", text: "Apply with a CV and follow each step, or post a job and read the applications. The jobs with the label Sample are made up, for practice." },
];

export const Inside = () => (
  <section aria-labelledby="inside" className="px-4 py-20 sm:py-28">
    <div className="mx-auto max-w-7xl">
      <h2 id="inside" className="mb-10 text-4xl tracking-tighter sm:text-5xl">
        What it does, line by line
      </h2>
      <ul className="border-t border-compilex-gray-dark">
        {parts.map(({ to, title, text }) => (
          <li key={to} className="border-b border-compilex-gray-dark">
            <Link
              to={to}
              className="group grid grid-cols-[auto_1fr_auto] items-start gap-x-4 gap-y-2 rounded-sm py-6 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden sm:gap-x-6 lg:grid-cols-[auto_20rem_1fr_auto]"
            >
              <Check className="mt-1.5 size-5 text-emerald-400" strokeWidth={3} aria-hidden />
              <h3 className="text-xl leading-8 transition-colors group-hover:text-compilex-red-light sm:text-2xl">{title}</h3>
              <p className="col-start-2 max-w-2xl leading-8 text-muted-foreground lg:col-start-3">{text}</p>
              <ArrowRight
                className="col-start-3 row-start-1 mt-1.5 size-5 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-white motion-reduce:transition-none lg:col-start-4"
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  </section>
);
