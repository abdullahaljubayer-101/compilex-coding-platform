import { BadgeCheck, Building2, ChartColumn, Code, FilePen, FileText, LogOut, Menu, ScrollText, Settings, UserRound, Users, X, type LucideIcon } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router";
import type { Me, Role } from "@compilex/shared";
import { useMe, useSignOut } from "@/api/me";
import { Button } from "@/components/ui/button";
import { withNext } from "@/lib/next-path";
import { useDisclosure } from "@/lib/use-disclosure";
import { cn, initialsOf } from "@/lib/utils";

type User = NonNullable<Me["user"]>;

const pages = [
  { to: "/practice", label: "Practice" },
  { to: "/compiler", label: "Compiler" },
  { to: "/leaderboard", label: "Leaderboard" },
  { to: "/learn", label: "Learn" },
  { to: "/jobs", label: "Jobs" },
  { to: "/assistant", label: "Assistant" },
];

/** What only this role has. */
const linksOf: Record<Role, { to: string; label: string; Icon: LucideIcon }[]> = {
  learner: [{ to: "/applications", label: "Your applications", Icon: FileText }],
  employer: [{ to: "/employer", label: "Your jobs", Icon: Building2 }],
  admin: [
    { to: "/admin", label: "Numbers", Icon: ChartColumn },
    { to: "/admin/approvals", label: "Approvals", Icon: BadgeCheck },
    { to: "/admin/users", label: "People", Icon: Users },
    { to: "/admin/content", label: "Content", Icon: FilePen },
    { to: "/admin/audit", label: "Audit log", Icon: ScrollText },
  ],
};

const focusRing = "rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden";

export default function Navbar() {
  const { me, user } = useMe();
  const { pathname } = useLocation();
  const { isOpen, container, button, toggle } = useDisclosure<HTMLElement>(pathname);

  return (
    <header
      ref={container}
      className="fixed inset-x-0 top-0 z-50 border-b border-compilex-gray-dark bg-compilex-dark/95 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
        <Link to="/" className={cn("flex items-center gap-2 text-xl font-bold tracking-tight text-white", focusRing)}>
          <Code className="size-6 text-compilex-red" aria-hidden />
          <span>
            Compile<span className="text-compilex-red-light">X</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden gap-1 md:flex">
          {pages.map((page) => (
            <PageLink key={page.to} {...page} />
          ))}
        </nav>

        <div className="flex h-10 items-center gap-2">
          {/* Empty until we know who it is, so nobody sees a "Sign in" that jumps away. */}
          {me && !user && <GuestButtons />}
          {user && <AccountMenu user={user} />}
          <Button
            ref={button}
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={isOpen ? "Close the menu" : "Open the menu"}
            aria-expanded={isOpen}
            aria-controls="phone-menu"
            onClick={toggle}
          >
            {isOpen ? <X aria-hidden /> : <Menu aria-hidden />}
          </Button>
        </div>
      </div>

      {isOpen && (
        <nav id="phone-menu" aria-label="Main" className="grid gap-1 border-t border-compilex-gray-dark p-4 md:hidden">
          {pages.map((page) => (
            <PageLink key={page.to} {...page} className="py-3 text-base" />
          ))}
          {me && !user && <PhoneGuestLinks />}
        </nav>
      )}
    </header>
  );
}

function PageLink({ to, label, className }: { to: string; label: string; className?: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          "px-3 py-2 text-sm transition-colors hover:bg-compilex-gray-dark hover:text-white",
          focusRing,
          isActive ? "font-medium text-white" : "text-gray-300",
          className,
        )
      }
    >
      {label}
    </NavLink>
  );
}

function GuestButtons() {
  const location = useLocation();
  return (
    <>
      <Button asChild variant="ghost" className="hidden md:inline-flex">
        <Link to={withNext("/sign-in", location)}>Sign in</Link>
      </Button>
      <Button asChild className="px-3 sm:px-4">
        <Link to={withNext("/demo", location)}>Try the demo</Link>
      </Button>
    </>
  );
}

function PhoneGuestLinks() {
  const location = useLocation();
  return (
    <div className="mt-3 grid grid-cols-2 gap-3 border-t border-compilex-gray-dark pt-4">
      <Button asChild variant="outline">
        <Link to={withNext("/sign-in", location)}>Sign in</Link>
      </Button>
      <Button asChild variant="outline">
        <Link to={withNext("/sign-up", location)}>Sign up</Link>
      </Button>
    </div>
  );
}

function AccountMenu({ user }: { user: User }) {
  const { pathname } = useLocation();
  const { isOpen, container, button, toggle } = useDisclosure<HTMLDivElement>(pathname);
  const signOut = useSignOut();
  const item = cn(
    "flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm text-gray-200 hover:bg-compilex-gray-dark hover:text-white",
    focusRing,
  );

  return (
    <div ref={container} className="relative">
      <button
        ref={button}
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        aria-controls="account-menu"
        className="grid size-10 place-items-center rounded-full border border-compilex-gray-light bg-compilex-gray-dark text-sm font-semibold text-white hover:border-compilex-red-light focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
      >
        <span aria-hidden>{initialsOf(user.displayName)}</span>
        <span className="sr-only">Account of {user.displayName}</span>
      </button>
      {isOpen && (
        <div
          id="account-menu"
          className="absolute right-0 mt-2 w-64 rounded-xl border border-compilex-gray-dark bg-compilex-dark-lighter p-2 shadow-xl shadow-black/40"
        >
          <div className="mb-2 border-b border-compilex-gray-dark px-3 pt-1 pb-3">
            <p className="truncate font-medium text-white">{user.displayName}</p>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          </div>
          <Link to={`/people/${user.username}`} className={item}>
            <UserRound className="size-4" aria-hidden /> Your profile
          </Link>
          <Link to="/settings" className={item}>
            <Settings className="size-4" aria-hidden /> Settings
          </Link>
          {linksOf[user.role].map(({ to, label, Icon }) => (
            <Link key={to} to={to} className={item}>
              <Icon className="size-4" aria-hidden /> {label}
            </Link>
          ))}
          <button
            type="button"
            className={item}
            disabled={signOut.isPending}
            onClick={() => signOut.mutate("/")}
          >
            <LogOut className="size-4" aria-hidden /> {user.isDemo ? "Leave the demo" : "Sign out"}
          </button>
        </div>
      )}
    </div>
  );
}
