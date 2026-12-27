import { messageOf } from "@/api/client";
import { Notice } from "@/components/Notice";
import { TextButton } from "@/components/TextLink";

export function LoadFailed({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <Notice kind="error">
      <p>{messageOf(error)}</p>
      <TextButton onClick={onRetry}>Try again</TextButton>
    </Notice>
  );
}
