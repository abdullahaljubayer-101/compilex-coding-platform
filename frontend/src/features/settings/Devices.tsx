import { devicesSchema } from "@compilex/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MonitorSmartphone } from "lucide-react";
import { api, messageOf } from "@/api/client";
import { LoadFailed } from "@/components/LoadFailed";
import { Notice } from "@/components/Notice";
import { Loading } from "@/components/Page";
import { Button } from "@/components/ui/button";
import { formatAgo, formatDay } from "@/lib/dates";

export function Devices() {
  const queryClient = useQueryClient();
  const { data, error, refetch } = useQuery({
    queryKey: ["devices"],
    queryFn: () => api.get("/me/sessions", devicesSchema),
  });
  const signOutOthers = useMutation({
    mutationFn: () => api.send("POST", "/auth/sign-out-others"),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["devices"] }),
  });

  if (error) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading what="your devices" />;
  const hasOthers = data.devices.some(({ isThisOne }) => !isThisOne);
  return (
    <div className="space-y-5">
      <ul className="divide-y divide-compilex-gray-dark">
        {data.devices.map(({ label, signedInAt, lastUsedAt, isThisOne }) => (
          <li key={signedInAt + label} className="flex items-center gap-4 py-3 first:pt-0">
            <MonitorSmartphone className="size-5 shrink-0 text-compilex-red-light" aria-hidden />
            <div className="min-w-0 text-sm">
              <p className="font-medium">{label}</p>
              <p className="text-muted-foreground">
                {isThisOne ? "This device" : `Last used ${formatAgo(lastUsedAt)}`}, signed in on {formatDay(signedInAt)}
              </p>
            </div>
          </li>
        ))}
      </ul>
      {signOutOthers.error && <Notice kind="error">{messageOf(signOutOthers.error)}</Notice>}
      {signOutOthers.isSuccess && !hasOthers && <Notice kind="success">All other devices are signed out.</Notice>}
      {hasOthers ? (
        <Button variant="outline" onClick={() => signOutOthers.mutate()} disabled={signOutOthers.isPending}>
          Sign out all other devices
        </Button>
      ) : (
        !signOutOthers.isSuccess && <p className="text-sm text-muted-foreground">You are not signed in anywhere else.</p>
      )}
    </div>
  );
}
