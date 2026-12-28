import { UserCheck, UserPlus } from "lucide-react";
import { Link, useLocation } from "react-router";
import { useMe } from "@/api/me";
import { useFollow } from "@/api/people";
import { messageOf } from "@/api/client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { withNext } from "@/lib/next-path";

interface FollowButtonProps {
  person: { username: string; displayName: string; isFollowed: boolean };
  /** Only the icon, for lists. */
  isSmall?: boolean;
}

/** For learners and admins. Signed-out visitors get to the demo, and employers see nothing. */
export function FollowButton({ person: { username, displayName, isFollowed }, isSmall = false }: FollowButtonProps) {
  const { me, user } = useMe();
  const location = useLocation();
  const follow = useFollow(username);
  if (!me || user?.role === "employer") return null;
  if (!user) {
    if (isSmall) return null;
    return (
      <Button asChild variant="outline">
        <Link to={withNext("/demo", location)}>
          <UserPlus aria-hidden /> Follow in the demo
        </Link>
      </Button>
    );
  }

  const label = isFollowed ? "Unfollow" : "Follow";
  const Icon = isFollowed ? UserCheck : UserPlus;
  function toggle() {
    // Not `disabled`, because that would take the focus away from the keyboard.
    if (follow.isPending) return;
    follow.mutate(!isFollowed, {
      onError: (error) => toast({ title: "That did not work", description: messageOf(error), variant: "destructive" }),
    });
  }
  return (
    <Button
      variant={isSmall ? "ghost" : isFollowed ? "outline" : "default"}
      size={isSmall ? "icon" : "default"}
      aria-disabled={follow.isPending}
      aria-label={`${label} ${displayName}`}
      title={isSmall ? label : undefined}
      onClick={toggle}
      className={isSmall && isFollowed ? "text-emerald-400 hover:text-emerald-300" : undefined}
    >
      <Icon aria-hidden /> {!isSmall && label}
    </Button>
  );
}
