import { Link, useLocation } from "react-router";
import { useMe } from "@/api/me";
import { Page } from "@/components/Page";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { homeOf } from "@/lib/roles";

const places = [
  { to: "/practice", label: "Practice" },
  { to: "/learn", label: "Learn" },
  { to: "/jobs", label: "Jobs" },
  { to: "/compiler", label: "Compiler" },
];

/** Looks like a failed test, because that is what it is. */
export default function NotFoundPage() {
  const { pathname } = useLocation();
  const { user } = useMe();
  return (
    <Page title="Page not found">
      <div className="mx-auto grid max-w-5xl gap-x-16 gap-y-10 py-8 sm:py-16 lg:grid-cols-2 lg:items-center">
        <div className="space-y-6">
          <p aria-hidden className="text-8xl leading-none font-extrabold tracking-tighter text-compilex-red sm:text-9xl">
            404
          </p>
          <h1 className="text-3xl text-balance sm:text-4xl">This page does not exist</h1>
          <p className="leading-7 text-gray-300">The address may be old, or it has a typing mistake.</p>
          <Button asChild>
            <Link to={user ? homeOf[user.role] : "/"}>{user ? "Go to your first page" : "Go to the home page"}</Link>
          </Button>
        </div>
        <div className="min-w-0 rounded-xl border border-compilex-gray-light bg-compilex-dark-lighter">
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 p-5 font-mono text-sm sm:p-6">
            <dt className="text-muted-foreground">open</dt>
            <dd className="line-clamp-3 wrap-anywhere">{pathname}</dd>
            <dt className="text-muted-foreground">expected</dt>
            <dd className="text-emerald-300">a page</dd>
            <dt className="text-muted-foreground">got</dt>
            <dd className="text-compilex-red-light">nothing</dd>
          </dl>
          <nav aria-label="Pages that exist" className="border-t border-compilex-gray-dark p-5 sm:p-6">
            <p className="mb-3 text-sm text-muted-foreground">These pages exist:</p>
            <ul className="flex flex-wrap gap-x-6 gap-y-3">
              {places.map(({ to, label }) => (
                <li key={to}>
                  <TextLink to={to}>{label}</TextLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </Page>
  );
}
