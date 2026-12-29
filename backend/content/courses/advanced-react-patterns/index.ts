import type { Course } from "../course.ts";
import { componentsThatFitTogether } from "./components-that-fit-together.ts";
import { sharingState } from "./sharing-state.ts";
import { slowOrBroken } from "./slow-or-broken.ts";
import { stateThatCannotLie } from "./state-that-cannot-lie.ts";
import { yourOwnHooks } from "./your-own-hooks.ts";

export const advancedReactPatterns: Course = {
  slug: "advanced-react-patterns",
  title: "Advanced React Patterns",
  level: "advanced",
  tags: ["React", "TypeScript"],
  summary: "Build components that stay easy to read, to test and to use again when an app grows. For React 19, and for people who have built a few components already.",
  goals: [
    "Build components that others can use in ways you did not plan",
    "Move logic into hooks of your own",
    "Shape the state so that impossible situations cannot happen",
    "Share values, skip needless work, and keep errors small",
  ],
  lessons: [componentsThatFitTogether, yourOwnHooks, stateThatCannotLie, sharingState, slowOrBroken],
};
