import type { Me } from "@compilex/shared";
import { Code } from "lucide-react";
import { Link } from "react-router";
import { useMe } from "@/api/me";
import { homeLabelOf, homeOf } from "@/lib/roles";

interface Group {
  title: string;
  links: { to: string; label: string }[];
}

const explore: Group = {
  title: "Explore",
  links: [
    { to: "/practice", label: "Practice" },
    { to: "/compiler", label: "Compiler" },
    { to: "/learn", label: "Learn" },
    { to: "/visualizer", label: "Visualizer" },
    { to: "/leaderboard", label: "Leaderboard" },
    { to: "/jobs", label: "Jobs" },
    { to: "/assistant", label: "Assistant" },
  ],
};

const goodToKnow: Group = {
  title: "Good to know",
  links: [
    { to: "/about", label: "About" },
    { to: "/contact", label: "Contact" },
    { to: "/privacy", label: "Privacy" },
    { to: "/terms", label: "Terms" },
  ],
};

const signUp = { to: "/sign-up", label: "Create an account" };

/** Nobody who is signed in needs a link to sign in. */
function startLinks(user: Me["user"]): Group {
  if (!user) return { title: "Get started", links: [{ to: "/demo", label: "Try the demo" }, signUp, { to: "/sign-in", label: "Sign in" }] };
  const own = [
    { to: homeOf[user.role], label: homeLabelOf[user.role] },
    { to: "/settings", label: "Settings" },
  ];
  return user.isDemo ? { title: "Your demo", links: [...own, signUp] } : { title: "Your account", links: [...own, { to: `/people/${user.username}`, label: "Your profile" }] };
}

const linkStyle =
  "rounded-sm text-sm text-gray-400 hover:text-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden";

export default function Footer() {
  const { me, user, error } = useMe();
  return (
    <footer className="border-t border-compilex-gray-dark bg-compilex-dark-lighter px-4 py-12">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 md:grid-cols-5">
        <div className="col-span-2">
          <p className="mb-3 flex items-center gap-2 text-xl font-bold">
            <Code className="size-6 text-compilex-red" aria-hidden />
            <span>
              Compile<span className="text-compilex-red-light">X</span>
            </span>
          </p>
          <p className="max-w-xs text-sm text-gray-400">
            Write code, let tests judge it, and learn from what fails.
          </p>
        </div>
        {/* On a phone, the two short lists stand beside the long one. */}
        <LinkList {...explore} className="row-span-2 md:row-span-1" />
        {/* Not visible until we know who it is, so no link changes under the finger. */}
        <LinkList {...startLinks(user)} className={me || error ? undefined : "invisible"} />
        <LinkList {...goodToKnow} />
      </div>
      <div className="mx-auto mt-10 flex max-w-7xl flex-wrap justify-between gap-4 border-t border-compilex-gray-dark pt-6">
        <p className="text-sm text-gray-400">© {new Date().getFullYear()} CompileX</p>
        <a href="https://github.com/abdullahaljubayer-101/compilex-coding-platform" className={linkStyle}>
          Source code on GitHub
        </a>
      </div>
    </footer>
  );
}

function LinkList({ title, links, className }: Group & { className?: string | undefined }) {
  return (
    <nav aria-label={title} className={className}>
      <h2 className="mb-4 font-semibold">{title}</h2>
      <ul className="space-y-3">
        {links.map(({ to, label }) => (
          <li key={to}>
            <Link to={to} className={linkStyle}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
