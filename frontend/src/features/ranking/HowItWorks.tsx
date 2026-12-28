import { badges, badgeInfo, badgesForLater, difficulties, difficultyNames, lessonQuizXp, levelStartsAt, weeklyBonusXp, xpFor } from "@compilex/shared";
import { Panel } from "@/components/ui/panel";
import { badgeIcons } from "./badge-icons";

const points = difficulties.map((difficulty) => `${xpFor[difficulty]} for ${difficultyNames[difficulty].toLowerCase()}`).join(", ");

const rules = [
  {
    title: "XP",
    text: `A solved problem brings XP once: ${points}. The challenge of the week brings ${weeklyBonusXp} more. Quizzes will bring ${lessonQuizXp} each when the lessons open. Until then, only a few sample people have such points.`,
  },
  { title: "Levels", text: `Level 2 starts at ${levelStartsAt(2)} XP, level 3 at ${levelStartsAt(3)} and level 5 at ${levelStartsAt(5).toLocaleString("en")}. Each level is a bit longer than the one before.` },
  { title: "Places", text: "People with the same XP share a place. The one who had the points first stands higher in the list. Without XP there is no place." },
  { title: "Streaks", text: "Every day with a right answer counts, also when you solve an old problem with new code. Code that was accepted before does not count again, whatever its spaces and line breaks are. You have until midnight in Dhaka to keep your streak." },
  { title: "Time", text: "Days, weeks and months start at midnight in Dhaka, and a week starts on Monday." },
  { title: "Who is here", text: "Learners who show their profile. Employers and admins get no points. You can hide yourself in the settings." },
];

export const HowItWorks = () => (
  <Panel aria-labelledby="how-it-works" className="space-y-8">
    <h2 id="how-it-works" className="text-2xl font-bold">
      How it works
    </h2>
    <dl className="grid gap-x-10 gap-y-6 md:grid-cols-2">
      {rules.map(({ title, text }) => (
        <div key={title} className="space-y-1">
          <dt className="font-semibold">{title}</dt>
          <dd className="text-sm leading-6 text-muted-foreground">{text}</dd>
        </div>
      ))}
    </dl>
    <div className="space-y-4">
      <h3 className="font-semibold">Badges</h3>
      <ul className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
        {badges.map((badge) => {
          const Icon = badgeIcons[badge];
          return (
            <li key={badge} className="flex gap-3">
              <Icon className="mt-0.5 size-5 shrink-0 text-amber-200" aria-hidden />
              <div>
                <p className="text-sm font-medium">{badgeInfo[badge].name}</p>
                <p className="text-sm text-muted-foreground">
                  {badgeInfo[badge].rule}
                  {badgesForLater.includes(badge) && " Nobody can earn it yet, because the courses are not open."}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  </Panel>
);
