import type { Course, Path, PlannedTutorial } from "./course.ts";
import { introductionToPython } from "./introduction-to-python/index.ts";
import { typescriptFundamentals } from "./typescript-fundamentals/index.ts";

/** The ones that are ready stand first. */
export const courses: Course[] = [
  introductionToPython,
  typescriptFundamentals,
  {
    slug: "data-structures-and-algorithms",
    title: "Data Structures & Algorithms",
    level: "advanced",
    tags: ["Algorithms", "Problem solving"],
    summary: "Choose the right way to keep your data, and see why some programs are a thousand times faster than others.",
    goals: [],
    lessons: [],
  },
  {
    slug: "advanced-react-patterns",
    title: "Advanced React Patterns",
    level: "advanced",
    tags: ["React", "Frontend"],
    summary: "Build components that stay easy to read, to test and to use again when an app grows.",
    goals: [],
    lessons: [],
  },
  {
    slug: "ui-ux-design-principles",
    title: "UI/UX Design Principles",
    level: "beginner",
    tags: ["Design", "Frontend"],
    summary: "Make pages that people understand at once, with contrast, space, clear words and honest buttons.",
    goals: [],
    lessons: [],
  },
  {
    slug: "machine-learning-basics",
    title: "Machine Learning Basics",
    level: "intermediate",
    tags: ["Python", "Data"],
    summary: "Understand how a program can learn from examples, and how to notice when it has learned the wrong thing.",
    goals: [],
    lessons: [],
  },
];

export const paths: Path[] = [
  {
    slug: "front-end-developer",
    title: "Front-End Developer",
    level: "beginner",
    summary: "Build the part of an app that people see and touch.",
    courses: ["typescript-fundamentals", "ui-ux-design-principles", "advanced-react-patterns"],
  },
  {
    slug: "back-end-developer",
    title: "Back-End Developer",
    level: "intermediate",
    summary: "Write the programs behind a page, which keep the data and follow the rules.",
    courses: ["introduction-to-python", "typescript-fundamentals", "data-structures-and-algorithms"],
  },
  {
    slug: "full-stack-developer",
    title: "Full-Stack Developer",
    level: "advanced",
    summary: "Learn both sides and build a whole app from the first click to the database.",
    courses: ["introduction-to-python", "typescript-fundamentals", "data-structures-and-algorithms", "advanced-react-patterns"],
  },
];

export const tutorials: PlannedTutorial[] = [
  {
    slug: "rest-api-with-node-and-express",
    title: "Building a REST API with Node.js and Express",
    summary: "From an empty folder to an API with a Postgres database, checked input and clear errors.",
    tags: ["Node.js", "Express", "API"],
  },
  {
    slug: "css-grid-layout",
    title: "CSS Grid Layout Mastery",
    summary: "Arrange a page in rows and columns that fit every screen.",
    tags: ["CSS", "Frontend"],
  },
  {
    slug: "javascript-closures",
    title: "Understanding JavaScript Closures",
    summary: "Why a function remembers the variables around it, and what that is good for.",
    tags: ["JavaScript"],
  },
  {
    slug: "git-workflow-for-teams",
    title: "Git Workflow for Teams",
    summary: "Work on the same code with others without losing anything: branches, reviews and conflicts.",
    tags: ["Git", "Teamwork"],
  },
  {
    slug: "deploying-react-with-github-actions",
    title: "Deploying React Apps with GitHub Actions",
    summary: "Test and publish an app automatically after every push.",
    tags: ["React", "CI/CD"],
  },
  {
    slug: "accessible-web-forms",
    title: "Building Accessible Web Forms",
    summary: "Forms that everybody can fill in, with a mouse, a keyboard or a screen reader.",
    tags: ["Accessibility", "HTML"],
  },
];
