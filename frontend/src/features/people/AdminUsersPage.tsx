import { roleSchema, roles, userListSchema, type UserList } from "@compilex/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import type { FormEvent } from "react";
import { Link, NavigationType, useNavigationType, useSearchParams } from "react-router";
import { api } from "@/api/client";
import { SignedInPage } from "@/app/SignedInPage";
import { LoadFailed } from "@/components/LoadFailed";
import { Notice } from "@/components/Notice";
import { Loading, PageHeading } from "@/components/Page";
import { Initials, RoleBadge, SampleBadge } from "@/components/PersonBadges";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { formatDay } from "@/lib/dates";
import { roleInfo } from "@/lib/roles";

export default function AdminUsersPage() {
  return (
    <SignedInPage title="People">
      {(user) => (
        <>
          <PageHeading title="People">
            {user.isDemo
              ? "Everyone in the demo: sample people and your own demo accounts. Real people are never shown here."
              : "Everyone with an account, and the sample people."}
          </PageHeading>
          {user.role !== "admin" && <Notice>This page is only for admins.</Notice>}
          {user.needsTwoStep && (
            <Notice>
              <p>This page shows personal data. Please turn on two-step sign-in first.</p>
              <TextLink to="/settings#two-step">Turn it on in the settings</TextLink>
            </Notice>
          )}
          {user.role === "admin" && !user.needsTwoStep && <People />}
        </>
      )}
    </SignedInPage>
  );
}

function People() {
  // The search lives in the address, so the back button and a reload keep it.
  const [params, setParams] = useSearchParams();
  const search = params.get("search") ?? "";
  const role = roleSchema.safeParse(params.get("role")).data ?? "";
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);

  // Back and forward fill the form again. After a search it stays as it is, so nothing typed meanwhile gets lost.
  const formKey = useNavigationType() === NavigationType.Pop ? `${search} ${role}` : "typed";

  const query = new URLSearchParams({ search, page: String(page), ...(role && { role }) }).toString();
  const { data, error, refetch } = useQuery({
    queryKey: ["people", query],
    queryFn: () => api.get(`/admin/users?${query}`, userListSchema),
    placeholderData: keepPreviousData,
  });

  function onSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setParams(withoutEmpty({ search: form.get("search"), role: form.get("role") }));
  }

  return (
    <div className="space-y-6">
      <form key={formKey} onSubmit={onSearch} role="search" className="grid gap-3 sm:grid-cols-[1fr_12rem_auto]">
        <Input name="search" type="search" aria-label="Name, username or email" placeholder="Name, username or email" defaultValue={search} className="h-11 bg-compilex-dark-lighter" />
        <select
          name="role"
          aria-label="Role"
          defaultValue={role}
          className="h-11 rounded-md border border-compilex-gray-light bg-compilex-dark-lighter px-3 text-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden md:text-sm"
        >
          <option value="">All roles</option>
          {roles.map((value) => (
            <option key={value} value={value}>
              {roleInfo[value].label}
            </option>
          ))}
        </select>
        <Button type="submit" className="h-11">
          <Search aria-hidden /> Search
        </Button>
      </form>
      {error && <LoadFailed error={error} onRetry={() => void refetch()} />}
      {!data && !error && <Loading what="the people" />}
      {data && !error && <Results {...data} page={page} toPage={(page) => `?${withoutEmpty({ search, role, page: String(page) })}`} />}
    </div>
  );
}

const withoutEmpty = (values: Record<string, FormDataEntryValue | null>) =>
  new URLSearchParams(Object.entries(values).filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1] !== ""));

function Results({ users, total, pageSize, page, toPage }: UserList & { page: number; toPage: (page: number) => string }) {
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  return (
    <>
      <p role="status" className="text-sm text-muted-foreground">
        {total === 1 ? "1 person" : `${total} people`}
      </p>
      {users.length === 0 ? (
        <Panel className="text-center text-muted-foreground">Nobody fits this search. Try fewer letters or another role.</Panel>
      ) : (
        <Panel className="p-0 sm:p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-compilex-gray-dark text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium sm:px-6">Person</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">Role</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Status</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-compilex-gray-dark">
              {users.map((user) => (
                <PersonRow key={user.username} {...user} />
              ))}
            </tbody>
          </table>
        </Panel>
      )}
      {lastPage > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between gap-4 text-sm">
          <PageButton to={toPage(page - 1)} isOff={page <= 1} label="Previous" />
          <span className="text-muted-foreground">
            Page {page} of {lastPage}
          </span>
          <PageButton to={toPage(page + 1)} isOff={page >= lastPage} label="Next" />
        </nav>
      )}
    </>
  );
}

function PersonRow({ username, displayName, email, role, status, isSample, joinedAt }: UserList["users"][number]) {
  const statusText = status === "active" ? "Active" : "Suspended";
  return (
    <tr>
      <td className="max-w-0 px-4 py-3 sm:px-6 md:w-1/2">
        <div className="flex items-center gap-3">
          <Initials name={displayName} />
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <TextLink to={`/people/${username}`} className="truncate no-underline hover:underline">
                {displayName}
              </TextLink>
              {isSample && <SampleBadge />}
            </div>
            <p className="truncate text-muted-foreground">{email}</p>
            {/* The other columns do not fit on a phone. */}
            <p className="flex flex-wrap items-center gap-2 text-muted-foreground sm:hidden">
              <RoleBadge role={role} /> {status === "suspended" && statusText}
            </p>
          </div>
        </div>
      </td>
      <td className="hidden px-4 py-3 sm:table-cell">
        <RoleBadge role={role} />
      </td>
      <td className="hidden px-4 py-3 md:table-cell">{statusText}</td>
      <td className="hidden px-4 py-3 whitespace-nowrap md:table-cell">{formatDay(joinedAt)}</td>
    </tr>
  );
}

function PageButton({ to, isOff, label }: { to: string; isOff: boolean; label: string }) {
  if (isOff) {
    return (
      <Button variant="outline" disabled>
        {label}
      </Button>
    );
  }
  return (
    <Button asChild variant="outline">
      <Link to={to}>{label}</Link>
    </Button>
  );
}
