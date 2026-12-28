import type { CourseSummary } from "@compilex/shared";
import { Bookmark } from "lucide-react";
import { messageOf } from "@/api/client";
import { useSaveCourse } from "@/api/learning";
import { useMe } from "@/api/me";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

/** Only for signed-in people, because nobody else has a place for saved courses. */
export function SaveButton({ course }: { course: Pick<CourseSummary, "slug" | "title" | "isSaved"> }) {
  const { user } = useMe();
  const save = useSaveCourse(course.slug);
  const { toast } = useToast();
  if (!user) return null;

  // The new state shows at once, before the answer of the API is there.
  const isSaved = save.isPending ? save.variables : course.isSaved;
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-pressed={isSaved}
      aria-label={`Save ${course.title}`}
      onClick={() =>
        !save.isPending && save.mutate(!isSaved, { onError: (error) => toast({ title: "Not saved", description: messageOf(error) }) })
      }
    >
      <Bookmark className={cn(isSaved && "fill-compilex-red-light text-compilex-red-light")} aria-hidden />
    </Button>
  );
}
