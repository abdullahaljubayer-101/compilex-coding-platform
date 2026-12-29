import { roleSchema, roles, userListSchema, userStatusSchema, type UserList } from "@compilex/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { NavigationType, useNavigationType, useSearchParams } from "react-router";
import { api } from "@/api/client";
import { RolePage } from "@/app/RolePage";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading } from "@/components/Page";
import { Pages } from "@/components/Pages";
import { Initials, RoleBadge, SampleBadge, SuspendedBadge } from "@/components/PersonBadges";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { formatDay } from "@/lib/dates";
import { usePage } from "@/lib/use-page";
import { roleInfo } from "@/lib/roles";
import { ManagePerson } from "./ManagePerson";

const AdminUsersPage = () => (
  <RolePage
    title="People"
    role="admin"
    about={(user) =>
      user.isDemo
        ? "Everyone in the demo: people whom you can manage, your own demo accounts, and the sample people whom all visitors see. Real people are never shown here."
        : "Everyone with an account, sample people whom only you see and can manage, and the sample people of the whole site."
    }
  >
    {() => <People />}
  </RolePage>
);

export default AdminUsersPage;

function People() {
  // The search lives in the address, so the back button and a reload keep it.
  const [params, setParams] = useSearchParams();
  const search = params.get("search") ?? "";
  const role = roleSchema.safeParse(params.get("role")).data ?? "";
  const status = userStatusSchema.safeParse(params.get("status")).data ?? "";
  const { page } = usePage();

  // Back and forward fill the form again. After a search it stays as it is, so nothing typed meanwhile gets lost.
  const formKey = useNavigationType() === NavigationType.Pop ? `${search} ${role} ${status}` : "typed";

  const query = new URLSearchParams({ search, page: String(page), ...(role && { role }), ...(status && { status }) }).toString();
  const { data, error, refetch } = useQuery({
    queryKey: ["people", query],
    queryFn: () => api.get(`/admin/users?${query}`, userListSchema),
    placeholderData: keepPreviousData,
  });

  function onSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setParams(withoutEmpty({ search: form.get("search"), role: form.get("role"), status: form.get("status") }));
  }

  return (
    <div className="space-y-6">
      <form key={formKey} onSubmit={onSearch} role="search" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_11rem_11rem_auto]">
        <Input name="search" type="search" aria-label="Name, username or email" placeholder="Name, username or email" defaultValue={search} className="h-11 bg-compilex-dark-lighter sm:col-span-2 lg:col-span-1" />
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
        <select
          name="status"
          aria-label="Status"
          defaultValue={status}
          className="h-11 rounded-md border border-compilex-gray-light bg-compilex-dark-lighter px-3 text-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden md:text-sm"
        >
          <option value="">Every status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
        <Button type="submit" className="h-11 sm:col-span-2 lg:col-span-1">
          <Search aria-hidden /> Search
        </Button>
      </form>
      {error && <LoadFailed error={error} onRetry={() => void refetch()} />}
      {!data && !error && <Loading what="the people" />}
      {data && !error && <Results {...data} page={page} toPage={(page) => `?${withoutEmpty({ search, role, status, page: String(page) })}`} />}
    </div>
  );
}

const withoutEmpty = (values: Record<string, FormDataEntryValue | null>) =>
  new URLSearchParams(Object.entries(values).filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1] !== ""));

function Results({ users, total, pageSize, page, toPage }: UserList & { page: number; toPage: (page: number) => string }) {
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
                <th className="hidden px-4 py-3 font-medium lg:table-cell">Joined</th>
                <th className="px-4 py-3 text-right font-medium sm:px-6">Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-compilex-gray-dark">
              {users.map((user) => (
                <PersonRow key={user.id} user={user} />
              ))}
            </tbody>
          </table>
        </Panel>
      )}
      <Pages page={page} count={Math.ceil(total / pageSize)} addressOf={toPage} />
    </>
  );
}

const fixedLabels = { you: "This is you", sample: "Same for everyone", demo_account: "Your demo account" };

function PersonRow({ user }: { user: UserList["users"][number] }) {
  const { username, displayName, email, role, status, isSample, joinedAt, fixedBecause } = user;
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
  const isSuspended = status === "suspended";
  return (
    <>
      <tr>
        <td className="max-w-0 px-4 py-3 sm:px-6 md:w-1/2">
          <div className="flex items-center gap-3">
            <Initials name={displayName} className="hidden sm:grid" />
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                {/* Somebody who is suspended has no public profile. */}
                {isSuspended ? (
                  <span className="truncate">{displayName}</span>
                ) : (
                  <TextLink to={`/people/${username}`} className="truncate no-underline hover:underline">
                    {displayName}
                  </TextLink>
                )}
                {isSample && <SampleBadge />}
              </div>
              <p className="truncate text-muted-foreground">{email}</p>
              {/* The other columns do not fit on a phone. */}
              <p className="flex flex-wrap items-center gap-2 sm:hidden">
                <RoleBadge role={role} /> {isSuspended && <SuspendedBadge />}
              </p>
            </div>
          </div>
        </td>
        <td className="hidden px-4 py-3 sm:table-cell">
          <RoleBadge role={role} />
        </td>
        <td className="hidden px-4 py-3 md:table-cell">{isSuspended ? <SuspendedBadge /> : "Active"}</td>
        <td className="hidden px-4 py-3 whitespace-nowrap lg:table-cell">{formatDay(joinedAt)}</td>
        <td className="w-24 px-4 py-3 text-right sm:w-auto sm:px-6">
          {fixedBecause ? (
            <span className="text-xs text-muted-foreground">{fixedLabels[fixedBecause]}</span>
          ) : (
            <Button
              variant="outline"
              size="sm"
              aria-label={`Manage: ${displayName}`}
              aria-expanded={isOpen}
              aria-controls={isOpen ? panelId : undefined}
              onClick={() => setIsOpen(!isOpen)}
            >
              Manage
            </Button>
          )}
        </td>
      </tr>
      {isOpen && !fixedBecause && (
        <tr id={panelId} className="border-t-0! bg-compilex-dark/40">
          <td colSpan={5} className="px-4 py-5 sm:px-6">
            <ManagePerson {...user} />
          </td>
        </tr>
      )}
    </>
  );
}
