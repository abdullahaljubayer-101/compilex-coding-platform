import type { Course } from "../course.ts";
import { formsWithoutGuessing } from "./forms-without-guessing.ts";
import { oneClearNextStep } from "./one-clear-next-step.ts";
import { pagesForEverybody } from "./pages-for-everybody.ts";
import { readableText } from "./readable-text.ts";
import { spaceAndOrder } from "./space-and-order.ts";

export const uiUxDesignPrinciples: Course = {
  slug: "ui-ux-design-principles",
  title: "UI/UX Design Principles",
  level: "beginner",
  tags: ["Design", "CSS"],
  summary: "Make pages that people understand at once, with contrast, space, clear words and honest buttons. Every rule comes with a good and a bad example.",
  goals: [
    "Choose colors and sizes that everybody can read",
    "Order a page with space and straight lines",
    "Lead people to the next step, and tell them what happens",
    "Build forms and pages that work for everybody",
  ],
  lessons: [readableText, spaceAndOrder, oneClearNextStep, formsWithoutGuessing, pagesForEverybody],
};
