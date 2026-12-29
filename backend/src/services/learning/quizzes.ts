import type { QuizInput, QuizResult } from "@compilex/shared";
import type { Question } from "../../../content/courses/course.ts";
import { fieldError } from "../../app-error.ts";
import { limits } from "../../policies/limits.ts";
import { canEarn } from "../../policies/permissions.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Database } from "../../ports/database.ts";
import type { Scope } from "../../ports/scope.ts";
import type { User } from "../../ports/user-repository.ts";
import type { ContentViews } from "../content/views.ts";
import type { Limiter } from "../limiter.ts";
import { noReward, type Rewards } from "../ranking/rewards.ts";
import { library } from "./library.ts";

/** Checking the answers of a quiz. Everybody may try as often as they like. */
export interface QuizService {
  attempt(scope: Scope, user: User, course: string, lesson: string, input: QuizInput): Promise<QuizResult>;
}

interface Parts {
  content: ContentViews;
  rewards: Rewards;
  database: Database;
  limiter: Limiter;
  clock: Clock;
}

export function createQuizService({ content, rewards, database, limiter, clock }: Parts): QuizService {
  return {
    async attempt(scope, user, courseSlug, lessonSlug, input) {
      const view = await content.of(scope);
      const { quiz } = view.findLesson(view.findCourse(courseSlug), lessonSlug);
      const answers = check(quiz, input.answers);
      await limiter.take(limits.savesPerUser, user.id);

      const isPassed = answers.every(({ isRight }) => isRight);
      const nothingNew = { ...noReward, finishesCourse: false };
      if (!isPassed) return toResult(answers, nothingNew);

      const passedAt = clock();
      const news = await database.transaction(async (repositories) => {
        // Two attempts at the same moment wait for each other here, so only the first one finds the lesson new.
        await repositories.users.lock(user.id);
        const { learning } = repositories;
        await learning.enroll(scope, { userId: user.id, type: "course", slug: courseSlug, createdAt: passedAt });
        const isNew = await learning.pass(scope, { userId: user.id, course: courseSlug, lesson: lessonSlug, passedAt });
        if (!isNew) return nothingNew;
        const finished = library.finished(await learning.passed(user.id));
        const reward = canEarn(user)
          ? await rewards.giveForQuiz(repositories, scope, { userId: user.id, ref: `${courseSlug}/${lessonSlug}`, passedAt })
          : noReward;
        return { ...reward, finishesCourse: finished.some(({ slug }) => slug === courseSlug) };
      });
      return toResult(answers, news);
    },
  };
}

function check(quiz: Question[], chosen: number[]): QuizResult["answers"] {
  const isComplete = chosen.length === quiz.length && chosen.every((place, index) => quiz[index]!.options[place]);
  if (!isComplete) throw fieldError("answers", "Choose one answer for every question.");
  return quiz.map(({ options }, index) => {
    const { isRight = false, why } = options[chosen[index]!]!;
    return { isRight, why };
  });
}

const toResult = (
  answers: QuizResult["answers"],
  { xp, newLevel, newBadges, finishesCourse }: Pick<QuizResult, "xp" | "newLevel" | "newBadges" | "finishesCourse">,
): QuizResult => ({ answers, isPassed: answers.every(({ isRight }) => isRight), xp, newLevel, newBadges, finishesCourse });
