import { roles, type Role } from "@compilex/shared";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { api, messageOf } from "@/api/client";
import { useIdentityChange, useMe, useSignOut } from "@/api/me";
import { TextButton } from "@/components/TextLink";
import { roleInfo } from "@/lib/roles";
import { cn } from "@/lib/utils";

/** Always at the bottom of the screen while the demo is on. */
export function DemoBar() {
  const { user } = useMe();
  if (!user?.isDemo) return null;
  return (
    <>
      {/* Keeps the end of the page free from the bar. */}
      <div aria-hidden className="h-28 bg-compilex-dark-lighter sm:h-16" />
      <OpenBar role={user.role} />
    </>
  );
}

function OpenBar({ role }: { role: Role }) {
  const refresh = useIdentityChange();
  const signOut = useSignOut();
  const navigate = useNavigate();
  const switchRole = useMutation({
    mutationFn: (next: Role) => api.send("POST", "/demo/switch", { role: next }),
    onSettled: refresh,
  });
  const leaveTo = (path: string) => signOut.mutate(undefined, { onSuccess: () => void navigate(path) });
  const isBusy = switchRole.isPending || signOut.isPending;

  return (
    <aside
      aria-label="Demo"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-compilex-red/60 bg-compilex-dark-lighter px-4 py-3"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm">
        <div className="flex w-full items-center justify-between gap-4 sm:w-auto">
          <p className="font-semibold whitespace-nowrap text-white">Demo mode</p>
          <div role="group" aria-label="Role" className="flex rounded-lg border border-compilex-gray-light p-0.5">
            {roles.map((candidate) => (
              <button
                key={candidate}
                type="button"
                aria-pressed={candidate === role}
                disabled={isBusy}
                onClick={() => candidate !== role && switchRole.mutate(candidate)}
                className={cn(
                  "rounded-md px-3 py-1.5 font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                  candidate === role ? "bg-compilex-red-dark text-white" : "text-gray-300 hover:text-white",
                )}
              >
                {roleInfo[candidate].label}
              </button>
            ))}
          </div>
        </div>
        {switchRole.error && (
          <p role="alert" className="text-compilex-red-light">
            {messageOf(switchRole.error)}
          </p>
        )}
        <div className="flex w-full justify-between gap-6 sm:w-auto">
          <TextButton disabled={isBusy} onClick={() => leaveTo("/")}>
            Leave the demo
          </TextButton>
          <TextButton disabled={isBusy} onClick={() => leaveTo("/sign-up")}>
            Create a real account
          </TextButton>
        </div>
      </div>
    </aside>
  );
}
