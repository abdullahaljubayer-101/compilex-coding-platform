import type { LearnerProfile, PublicProfile } from "@compilex/shared";
import { ExternalLink } from "lucide-react";
import { Link, useParams } from "react-router";
import { ApiError } from "@/api/client";
import { useMe } from "@/api/me";
import { usePerson } from "@/api/people";
import { LoadFailed } from "@/components/LoadFailed";
import { Meter } from "@/components/Meter";
import { Notice } from "@/components/Notice";
import { Loading, Page } from "@/components/Page";
import { Initials, RoleBadge, SampleBadge } from "@/components/PersonBadges";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { BadgeList } from "@/features/ranking/BadgeList";
import { describeLongest, describeStreak } from "@/features/ranking/describe";
import { Figure } from "@/features/ranking/Figure";
import { FollowButton } from "@/features/ranking/FollowButton";
import { LevelMeter } from "@/features/ranking/LevelMeter";
import { formatAgo, formatMonth } from "@/lib/dates";

export default function ProfilePage() {
  const { username = "" } = useParams();
  const { data, error, refetch } = usePerson(username);
  const isUnknown = error instanceof ApiError && error.code === "not_found";

  return (
    <Page title={data?.displayName ?? "Profile"}>
      <div className="mx-auto max-w-4xl space-y-6">
        {data && (
          <>
            <Person person={data} />
            {data.learner && <Learner learner={data.learner} isYou={data.isYou} />}
          </>
        )}
        {!data && !error && <Loading what="the profile" />}
        {!data && isUnknown && <UnknownPerson />}
        {!data && error && !isUnknown && <LoadFailed error={error} onRetry={() => void refetch()} />}
      </div>
    </Page>
  );
}

function Person({ person }: { person: PublicProfile }) {
  const { user } = useMe();
  const { displayName, username, role, bio, links, isSample, isYou, joinedAt, learner } = person;
  const addresses = [links.website, links.github, links.linkedin].filter((address) => address !== null);

  return (
    <Panel className="space-y-6">
      {isYou && user && !user.isPublic && (
        <Notice>Your profile is private. Only you can see this page, and only you see yourself on the leaderboard.</Notice>
      )}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <Initials name={displayName} className="size-20 text-2xl" />
        <div className="min-w-0 flex-1 space-y-2">
          <h1 className="text-2xl font-bold break-words">{displayName}</h1>
          <p className="break-all text-muted-foreground">@{username}</p>
          <div className="flex flex-wrap items-center gap-2">
            <RoleBadge role={role} />
            {isSample && <SampleBadge />}
          </div>
        </div>
        <div className="self-start">
          {isYou ? (
            <Button asChild variant="outline">
              <Link to="/settings">Edit your profile</Link>
            </Button>
          ) : (
            learner && <FollowButton person={{ username, displayName, isFollowed: learner.isFollowed }} />
          )}
        </div>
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
      <div className="space-y-1 text-sm text-muted-foreground">
        {learner && (
          <p>
            <Count of={learner.followers} one="follower" many="followers" />, follows{" "}
            <Count of={learner.following} one="person" many="people" />
          </p>
        )}
        <p>
          Here since {formatMonth(joinedAt)}
          {isSample && ". This person is made up, so that you can see how CompileX looks with people in it."}
        </p>
      </div>
    </Panel>
  );
}

const Count = ({ of, one, many }: { of: number; one: string; many: string }) => (
  <>
    <strong className="font-semibold text-white">{of}</strong> {of === 1 ? one : many}
  </>
);

function Learner({ learner, isYou }: { learner: LearnerProfile; isYou: boolean }) {
  const { standing, solved, problems, badges, lastSolved, courses } = learner;
  const { xp, rank, people, streak } = standing;
  return (
    <>
      <Panel aria-labelledby="points" className="space-y-6">
        <h2 id="points" className="text-lg font-semibold">
          Points
        </h2>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
          <Figure label="XP" value={xp} />
          <Figure label="Place" value={rank ?? "None yet"} of={rank === null ? undefined : people} />
          <Figure label="Day streak" value={streak.current} />
          <Figure label="Problems solved" value={solved} of={problems} />
        </dl>
        <LevelMeter xp={xp} />
        <p className="text-sm text-muted-foreground">
          {isYou ? describeStreak(streak) : describeLongest(streak)}
        </p>
      </Panel>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel aria-labelledby="badges" className="space-y-5">
          <h2 id="badges" className="text-lg font-semibold">
            Badges
          </h2>
          {badges.length > 0 || isYou ? (
            <BadgeList earned={badges} withMissing={isYou} />
          ) : (
            <p className="text-muted-foreground">No badges yet.</p>
          )}
        </Panel>
        <div className="space-y-6">
          <Panel aria-labelledby="solved" className="space-y-5">
            <h2 id="solved" className="text-lg font-semibold">
              Solved last
            </h2>
            {lastSolved.length > 0 && (
              <ul className="space-y-3">
                {lastSolved.map(({ slug, title, solvedAt }) => (
                  <li key={slug}>
                    <TextLink to={`/practice/problem/${slug}`}>{title}</TextLink>
                    <time dateTime={solvedAt} className="block text-sm text-muted-foreground">
                      {formatAgo(solvedAt)}
                    </time>
                  </li>
                ))}
              </ul>
            )}
            {lastSolved.length === 0 && !isYou && (
              <p className="text-muted-foreground">Nothing yet.{xp > 0 && " These points come from quizzes in the lessons."}</p>
            )}
            {lastSolved.length === 0 && isYou && (
              <>
                <p className="text-gray-300">Your first right answer brings points, a badge and a place on the leaderboard.</p>
                <Button asChild>
                  <Link to="/practice?tab=recommended">Find a first problem</Link>
                </Button>
              </>
            )}
          </Panel>
          <Courses courses={courses} isYou={isYou} />
        </div>
      </div>
    </>
  );
}

function Courses({ courses, isYou }: { courses: LearnerProfile["courses"]; isYou: boolean }) {
  if (courses.length === 0 && !isYou) return null;
  return (
    <Panel aria-labelledby="courses" className="space-y-5">
      <h2 id="courses" className="text-lg font-semibold">
        Courses
      </h2>
      {courses.length === 0 && (
        <p className="text-gray-300">
          Nothing started yet. <TextLink to="/learn">Look at the courses</TextLink>
        </p>
      )}
      <ul className="space-y-4 empty:hidden">
        {courses.map(({ slug, title, lessons, passed }) => (
          <li key={slug} className="space-y-2">
            <p>
              <TextLink to={`/learn/course/${slug}`}>{title}</TextLink>
            </p>
            <Meter part={passed / lessons} />
            <p className="text-sm text-muted-foreground">{passed === lessons ? "Finished" : `${passed} of ${lessons} lessons passed`}</p>
          </li>
        ))}
      </ul>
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
