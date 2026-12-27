import type { ProblemSummary } from "@compilex/shared";
import { Bookmark } from "lucide-react";
import { messageOf } from "@/api/client";
import { useMe } from "@/api/me";
import { useBookmark } from "@/api/practice";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

/** Only for signed-in people, because nobody else has a place for bookmarks. */
export function BookmarkButton({ problem }: { problem: Pick<ProblemSummary, "slug" | "title" | "isBookmarked"> }) {
  const { user } = useMe();
  const bookmark = useBookmark(problem);
  const { toast } = useToast();
  if (!user) return null;

  // The new state shows at once, before the answer of the API is there.
  const isMarked = bookmark.isPending ? bookmark.variables : problem.isBookmarked;
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-pressed={isMarked}
      aria-label={`Bookmark ${problem.title}`}
      onClick={() =>
        !bookmark.isPending &&
        bookmark.mutate(!isMarked, { onError: (error) => toast({ title: "Not saved", description: messageOf(error) }) })
      }
    >
      <Bookmark className={cn(isMarked && "fill-compilex-red-light text-compilex-red-light")} aria-hidden />
    </Button>
  );
}
