import { maxChats } from "@compilex/shared";
import { useChats, useDeleteChat } from "@/api/assistant";
import { Confirm } from "@/components/Confirm";
import { LoadFailed } from "@/components/LoadFailed";
import { TextLink } from "@/components/TextLink";
import { Panel } from "@/components/ui/panel";
import { formatAgo } from "@/lib/dates";

/** The own chats. `onDelete` tells the page, because it can show the one that is gone. */
export function ChatList({ current, onDelete }: { current: string | null; onDelete: (id: string) => void }) {
  const { data, error, refetch } = useChats();
  const remove = useDeleteChat();
  if (error && !data) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  return (
    <Panel aria-labelledby="chats" className="space-y-4 p-5 sm:p-5">
      <h2 id="chats" className="font-semibold">
        Your chats
      </h2>
      {data?.chats.length === 0 && <p className="text-sm text-muted-foreground">Your questions will be kept here. Only you can read them.</p>}
      <ul className="divide-y divide-compilex-gray-dark">
        {data?.chats.map(({ id, title, updatedAt }) => (
          <li key={id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0">
            <div className="min-w-0 flex-1 basis-36 space-y-1">
              <TextLink to={`/assistant?chat=${id}`} aria-current={id === current ? "page" : undefined} className="wrap-anywhere no-underline hover:underline aria-[current]:underline">
                {title}
              </TextLink>
              <p className="text-sm text-muted-foreground">{formatAgo(updatedAt)}</p>
            </div>
            <Confirm
              label="Delete"
              about={title}
              question="Delete this chat? It cannot be brought back."
              yes="Delete it"
              no="Keep it"
              act={() => remove.mutateAsync(id).then(() => onDelete(id))}
            />
          </li>
        ))}
      </ul>
      {(data?.chats.length ?? 0) > maxChats - 5 && (
        <p className="text-sm text-muted-foreground">We keep {maxChats} chats. A new one takes the place of the oldest.</p>
      )}
    </Panel>
  );
}
