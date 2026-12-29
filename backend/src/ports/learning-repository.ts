import type { Scope } from "./scope.ts";
import type { User } from "./user-repository.ts";

export type EnrollmentType = "course" | "path";

export interface Enrollment {
  userId: string;
  type: EnrollmentType;
  slug: string;
  createdAt: Date;
}

/** A lesson whose quiz somebody has passed. */
export interface PassedLesson {
  userId: string;
  course: string;
  /** Its slug, which is unique inside the course. */
  lesson: string;
  passedAt: Date;
}

/** Somebody who takes a course, as other people may see it. */
export interface CourseLearner extends Pick<User, "username" | "displayName" | "isSample"> {
  /** How many lessons of the course. */
  passed: number;
  /** The last passed lesson, or the start. */
  activeAt: Date;
}

/** Methods with a `userId` give only what this person did. The others show others, so they take the scope. */
export interface LearningRepository {
  /** Starting something twice changes nothing. The first date stays. */
  enroll(scope: Scope, enrollment: Enrollment): Promise<void>;
  /** The passed lessons stay. */
  leave(userId: string, type: EnrollmentType, slug: string): Promise<void>;
  /** The newest first. */
  enrollments(userId: string): Promise<Enrollment[]>;

  /** Keeps a passed lesson once, also when two requests arrive together. False means that it was passed before. */
  pass(scope: Scope, lesson: PassedLesson): Promise<boolean>;
  /** The oldest first. */
  passed(userId: string): Promise<PassedLesson[]>;

  /** How many people take each course. Nobody who hides the profile counts, except the reader. */
  countLearners(scope: Scope, readerId: string | null): Promise<Map<string, number>>;
  /** Who was active in a course last. The same people as in the count. */
  lastLearners(scope: Scope, readerId: string | null, course: string, limit: number): Promise<CourseLearner[]>;

  /** Puts these in the place of everything that sample people did before. */
  replaceSamples(enrollments: Enrollment[], passed: PassedLesson[]): Promise<void>;
}
