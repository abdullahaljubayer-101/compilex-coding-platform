import { decisionSchema } from "@compilex/shared";
import { useDecide } from "@/api/jobs";
import { TextField } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { Button } from "@/components/ui/button";
import { useForm } from "@/lib/use-form";
import { useInPlace } from "@/lib/use-in-place";

interface DecisionFormProps {
  kind: "companies" | "jobs";
  item: { id: string; name: string; isApproved: boolean; isRejected: boolean; updatedAt: string };
  /** Why it cannot be approved yet. */
  notYet?: string | false;
}

/** Yes with one click. A no needs a reason, because the employer reads it. */
export function DecisionForm({ kind, item, notYet }: DecisionFormProps) {
  const { isOpen: isRejecting, close, button } = useInPlace();
  const decide = useDecide(kind, item.id);
  const { form, errors, message, isBusy, forgetError } = useForm({
    schema: decisionSchema,
    read: (data) => ({ isApproved: !isRejecting, note: data.get("note") ?? "", seen: item.updatedAt }),
    submit: async (decision) => {
      await decide.mutateAsync(decision);
      close();
    },
  });
  return (
    <form {...form} className="space-y-4">
      {isRejecting && (
        <TextField
          name="note"
          label="What has to change?"
          rows={3}
          maxLength={500}
          autoFocus
          hint="The employer reads this, can correct it and send it again. Until the next approval, the employer cannot see any applications."
          error={errors["note"]}
        />
      )}
      {message && <Notice kind="error">{message}</Notice>}
      {notYet && !isRejecting && <p className="text-sm text-muted-foreground">{notYet}</p>}
      <div className="flex flex-wrap gap-3">
        {isRejecting ? (
          <>
            <Button type="submit" size="sm" disabled={isBusy}>
              Send it back
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                forgetError("note");
                close();
              }}
            >
              Cancel
            </Button>
          </>
        ) : (
          <>
            {!item.isApproved && (
              <Button type="submit" size="sm" disabled={isBusy || Boolean(notYet)} aria-label={`Approve: ${item.name}`}>
                Approve
              </Button>
            )}
            {!item.isRejected && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-label={`${item.isApproved ? "Take back the approval" : "Do not approve"}: ${item.name}`}
                {...button}
              >
                {item.isApproved ? "Take back the approval" : "Do not approve"}
              </Button>
            )}
          </>
        )}
      </div>
    </form>
  );
}
