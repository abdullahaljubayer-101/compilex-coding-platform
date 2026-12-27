import { publicProfileSchema, type PublicProfile } from "@compilex/shared";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { Link, useParams } from "react-router";
import { api, ApiError } from "@/api/client";
import { useMe } from "@/api/me";
import { LoadFailed } from "@/components/LoadFailed";
import { Notice } from "@/components/Notice";
import { Loading, Page } from "@/components/Page";
import { Initials, RoleBadge, SampleBadge } from "@/components/PersonBadges";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { formatMonth } from "@/lib/dates";

export default function ProfilePage() {
  const { username = "" } = useParams();
  const { data, error, refetch } = useQuery({
    queryKey: ["person", username],
    queryFn: () => api.get(`/people/${encodeURIComponent(username)}`, publicProfileSchema),
  });
  const isUnknown = error instanceof ApiError && error.code === "not_found";

  return (
    <Page title={data?.displayName ?? "Profile"}>
      <div className="mx-auto max-w-3xl">
        {data && <Profile person={data} />}
        {!data && !error && <Loading what="the profile" />}
        {!data && isUnknown && <UnknownPerson />}
        {!data && error && !isUnknown && <LoadFailed error={error} onRetry={() => void refetch()} />}
      </div>
    </Page>
  );
}

function Profile({ person }: { person: PublicProfile }) {
  const { user } = useMe();
  const { displayName, username, role, bio, links, isSample, isYou, joinedAt } = person;
  const addresses = [links.website, links.github, links.linkedin].filter((address) => address !== null);

  return (
    <Panel className="space-y-6">
      {isYou && user && !user.isPublic && <Notice>Your profile is private. Only you can see this page.</Notice>}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <Initials name={displayName} className="size-20 text-2xl" />
        <div className="min-w-0 flex-1 space-y-2">
          <h1 className="text-2xl font-bold break-words">{displayName}</h1>
          <p className="break-all text-muted-foreground">@{username}</p>
          <div className="flex flex-wrap gap-2">
            <RoleBadge role={role} />
            {isSample && <SampleBadge />}
          </div>
        </div>
        {isYou && (
          <Button asChild variant="outline" className="self-start">
            <Link to="/settings">Edit your profile</Link>
          </Button>
        )}
      </div>
      {bio && <p className="break-words whitespace-pre-line">{bio}</p>}
      {addresses.length > 0 && (
        <ul className="space-y-2 text-sm">
          {addresses.map((address) => (
            <li key={address}>
              {/* Written by a user, so search engines should not count it as our recommendation. */}
              <a
                href={address}
                rel="nofollow ugc noopener noreferrer"
                className="inline-flex max-w-full items-center gap-2 rounded-sm text-gray-200 underline decoration-compilex-red-light underline-offset-4 hover:text-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
              >
                <ExternalLink className="size-4 shrink-0" aria-hidden />
                <span className="truncate">{address.replace(/^https:\/\/(www\.)?|\/$/g, "")}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-muted-foreground">
        Here since {formatMonth(joinedAt)}
        {isSample && ". This person is made up, so that you can see how CompileX looks with people in it."}
      </p>
    </Panel>
  );
}

function UnknownPerson() {
  return (
    <div className="space-y-4 py-16 text-center">
      <h1 className="text-3xl font-bold text-balance">Nobody to see here</h1>
      <p className="text-muted-foreground">This person does not exist or keeps the profile private.</p>
      <Button asChild>
        <Link to="/leaderboard">Go to the leaderboard</Link>
      </Button>
    </div>
  );
}
