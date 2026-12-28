import { Bookmark } from "lucide-react";
import { messageOf } from "@/api/client";
import { useSave } from "@/api/learning";
import { useMe } from "@/api/me";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface Props {
  type: "course" | "tutorial";
  item: { slug: string; title: string; isSaved: boolean };
}

/** Only for signed-in people, because nobody else has a list of saved things. */
export function SaveButton({ type, item }: Props) {
  const { user } = useMe();
  const save = useSave(type, item.slug);
  const { toast } = useToast();
  if (!user) return null;

  // The new state shows at once, before the answer of the API is there.
  const isSaved = save.isPending ? save.variables : item.isSaved;
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-pressed={isSaved}
      aria-label={`Save ${item.title}`}
      onClick={() =>
        !save.isPending && save.mutate(!isSaved, { onError: (error) => toast({ title: "Not saved", description: messageOf(error) }) })
      }
    >
      <Bookmark className={cn(isSaved && "fill-compilex-red-light text-compilex-red-light")} aria-hidden />
    </Button>
  );
}
