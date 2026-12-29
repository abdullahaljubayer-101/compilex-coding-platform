import type { Page } from "@playwright/test";
import { courses } from "../../backend/content/courses/index.ts";
import { tutorials } from "../../backend/content/tutorials/index.ts";
import { account, enterDemo, signUp } from "../account.ts";
import { fitsEveryScreen } from "../fits.ts";
import { takeScreenshot } from "../screenshot.ts";
import { expect, test } from "../test.ts";

const [python, typescript] = courses as [(typeof courses)[number], (typeof courses)[number]];
const [first, second, third] = python.lessons as [(typeof python.lessons)[number], (typeof python.lessons)[number], (typeof python.lessons)[number]];
const coursePath = `/learn/course/${python.slug}`;

const lessonCount = courses.reduce((sum, { lessons }) => sum + lessons.length, 0);

const quiz = (page: Page) => page.getByRole("region", { name: "Quiz" });
const check = (page: Page) => quiz(page).getByRole("button", { name: /^Check/ });
/** The place of the right option for each question. The site never tells it, but the files of the lessons do. */
const rightPlaces = (lesson: typeof first) => lesson.quiz.map(({ options }) => options.findIndex(({ isRight }) => isRight));

async function openLesson(page: Page, lesson: typeof first, course = python) {
  await page.goto(`/learn/course/${course.slug}/${lesson.slug}`);
  await expect(page.getByRole("heading", { name: lesson.title, level: 1 })).toBeVisible();
}

async function choose(page: Page, places: number[]) {
  for (const [index, place] of places.entries()) await quiz(page).getByRole("group").and(page.locator("fieldset")).nth(index).getByRole("radio").nth(place).check();
}

test("a visitor without an account reads a lesson, chooses answers, enters the demo and passes the quiz", async ({ page }, { project }) => {
  const answers: string[] = [];
  page.on("response", (response) => {
    if (!response.url().includes("/api/courses/") || response.request().method() !== "GET") return;
    // The browser throws an answer away when the page is left before. The tests of the API look at every one of them.
    response.text().then((text) => answers.push(text), () => {});
  });
  await page.goto("/learn");
  await page.getByRole("link", { name: python.title }).first().click();
  await page.getByRole("link", { name: "Read the first lesson" }).click();
  await expect(page).toHaveURL(`${coursePath}/${first.slug}`);
  await expect(page.getByRole("group", { name: "Output of example 1", exact: true })).toBeVisible();
  await page.goto(`${coursePath}/${third.slug}`);

  const right = rightPlaces(third);
  const wrong = right.with(0, (right[0]! + 1) % 3);
  await choose(page, wrong);
  await expect(check(page)).toHaveCount(0);
  await quiz(page).getByRole("link", { name: "Try the demo" }).click();
  await page.getByRole("button", { name: /^Learner/ }).click();
  await expect(page).toHaveURL(`${coursePath}/${third.slug}`);
  // The chosen answers came along.
  await expect(quiz(page).getByRole("radio", { checked: true })).toHaveCount(3);

  await check(page).click();
  await expect(quiz(page).getByText("2 of 3 answers are right")).toBeVisible();
  await expect(quiz(page).getByText("Not right", { exact: true })).toHaveCount(1);
  await expect(quiz(page).getByText("Right", { exact: true })).toHaveCount(2);
  await takeScreenshot(page, `screenshots/quiz-wrong-${project.name}.png`);
  expect(answers.length).toBeGreaterThan(0);
  expect(answers.join("")).not.toMatch(/"(isRight|why)"/);

  await choose(page, right);
  await expect(quiz(page).getByText("Not right", { exact: true })).toHaveCount(0);
  // The result belongs to the old answers, so it is gone until the next check.
  await expect(quiz(page).getByText("of 3 answers are right")).toHaveCount(0);
  await check(page).click();
  await expect(quiz(page).getByText("Passed: +10 XP")).toBeVisible();
  await expect(page.getByText("Passed on")).toBeVisible();
  await takeScreenshot(page, `screenshots/quiz-passed-${project.name}.png`);
  await choose(page, wrong);
  await expect(quiz(page).getByText("Passed: +10 XP")).toHaveCount(0);
  await expect(quiz(page).getByRole("link", { name: /^Next lesson/ })).toHaveCount(0);
  await choose(page, right);
  await check(page).click();
  await expect(quiz(page).getByText("it brings no new points")).toBeVisible();

  await quiz(page).getByRole("link", { name: /^Next lesson/ }).click();
  await expect(page).toHaveURL(`${coursePath}/${python.lessons[3]!.slug}`);
  await expect(quiz(page).getByRole("radio", { checked: true })).toHaveCount(0);
  await page.goto("/people/demo-learner");
  await expect(page.getByRole("region", { name: "Points" })).toContainText("180");
});

test("a lesson leads to a fitting problem and to the visualizer", async ({ page }) => {
  await openLesson(page, third);
  await page.getByRole("link", { name: "Watch bubble sort step by step" }).click();
  await expect(page.getByRole("region", { name: "Bubble sort", exact: true })).toBeVisible();
  await page.goBack();
  await page.getByRole("link", { name: "Solve Longest Common Start" }).click();
  await expect(page.getByRole("heading", { name: "Longest Common Start", level: 1 })).toBeVisible();
});

test("a quiz works with the keyboard only, and says what is missing", async ({ page }) => {
  await enterDemo(page, "Learner");
  await openLesson(page, third);
  const right = rightPlaces(third);

  const radio = (question: number, place: number) => page.locator(`input[name="question-${question}"]`).nth(place);
  await radio(0, 0).focus();
  await page.keyboard.press("Space");
  for (let place = 0; place < right[0]!; place++) await page.keyboard.press("ArrowDown");
  await expect(radio(0, right[0]!)).toBeChecked();
  // Enter sends the form. The focus goes to the first question without an answer.
  await page.keyboard.press("Enter");
  await expect(quiz(page).getByText("Choose an answer for every question first.")).toBeVisible();
  await expect(radio(1, 0)).toBeFocused();

  for (const question of [1, 2]) {
    if (question === 2) await tabTo(page, `question-${question}`);
    await page.keyboard.press("Space");
    for (let place = 0; place < right[question]!; place++) await page.keyboard.press("ArrowDown");
    await expect(radio(question, right[question]!)).toBeChecked();
  }
  await page.keyboard.press("Tab");
  await expect(check(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(quiz(page).getByText("Passed: +10 XP")).toBeVisible();
  await expect(check(page)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(quiz(page).getByRole("link", { name: /^Next lesson/ })).toBeFocused();
});

/** The code of a question can be reached too, because it scrolls. */
async function tabTo(page: Page, name: string) {
  for (let presses = 0; presses < 5; presses++) {
    await page.keyboard.press("Tab");
    if ((await page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.name)) === name) return;
  }
  throw new Error(`The keyboard does not reach ${name}`);
}

test("a new account starts with nothing, but with a first step, and finishes a course", async ({ page }, { project }) => {
  await signUp(page, `learner-${project.name}-${Date.now()}@example.com`);
  await expect(account(page)).toBeVisible();
  await page.goto("/learn");
  await expect(page.getByText(`0 of ${lessonCount} lessons passed`)).toBeVisible();
  await page.getByRole("region", { name: "Start here" }).getByRole("link", { name: python.title }).click();
  await expect(page.getByText(/lessons passed$/)).toHaveCount(0);
  await page.getByRole("button", { name: "Start this course" }).click();

  for (const lesson of python.lessons) {
    await expect(page).toHaveURL(`${coursePath}/${lesson.slug}`);
    await choose(page, rightPlaces(lesson));
    await check(page).click();
    await expect(quiz(page).getByText("Passed: +10 XP")).toBeVisible();
    if (lesson !== python.lessons.at(-1)) await quiz(page).getByRole("link", { name: /^Next lesson/ }).click();
  }
  await expect(quiz(page).getByText("Course finished")).toBeVisible();
  await expect(quiz(page).getByText("New badge: Course Finisher")).toBeVisible();
  await takeScreenshot(page, `screenshots/course-finished-${project.name}.png`);
  await quiz(page).getByRole("link", { name: "Back to the course" }).click();
  await expect(page.getByText("You have passed every lesson of this course.")).toBeVisible();
  await expect(page.getByText("Passed on")).toHaveCount(5);
  await expect(page.getByRole("region", { name: /learners?$/ }).getByText("Nadia Khan").first()).toBeVisible();
});

test("the demo learner goes on with a course, saves another one, and starts and leaves a path", async ({ page }, { project }) => {
  await enterDemo(page, "Learner");
  await page.goto("/learn");
  await expect(page.getByRole("region", { name: `Go on with ${python.title}` })).toContainText(`Lesson 3 of 5: ${third.title}`);
  await takeScreenshot(page, `screenshots/learn-demo-${project.name}.png`);

  const start = page.getByRole("button", { name: /^Start this path ?: Front-End Developer$/ });
  await start.click();
  await page.getByRole("button", { name: /^Leave this path ?: Front-End Developer$/ }).click();
  await expect(start).toBeVisible();

  await page.getByRole("button", { name: "Saved" }).click();
  await expect(page).toHaveURL("/learn?tab=saved");
  const saved = page.getByRole("region", { name: "Saved" });
  await expect(saved.getByRole("heading", { level: 3 })).toHaveText([typescript.title, tutorials[0]!.title]);
  for (const { title } of [typescript, tutorials[0]!]) await saved.getByRole("button", { name: `Save ${title}` }).click();
  await expect(saved.getByText("Nothing saved yet")).toBeVisible();
  await saved.getByRole("button", { name: "See all courses" }).click();
  await expect(page.getByRole("region", { name: "Courses" }).getByRole("heading", { level: 3 })).toHaveCount(courses.length);

  await page.goto(coursePath);
  await expect(page.getByText("Passed on")).toHaveCount(2);
  await expect(page.getByRole("region", { name: "Lessons" }).getByText("Sample", { exact: true })).toHaveCount(2);
  await takeScreenshot(page, `screenshots/course-demo-${project.name}.png`);
  await page.getByRole("link", { name: "Go on with lesson 3" }).click();
  await expect(page.getByRole("heading", { name: third.title, level: 1 })).toBeVisible();
});

test("employers and admins learn too, but get no points", async ({ page }) => {
  for (const role of ["Employer", "Admin"] as const) {
    await enterDemo(page, role);
    await openLesson(page, second);
    await choose(page, rightPlaces(second));
    await check(page).click();
    await expect(quiz(page).getByText("points belong to learners")).toBeVisible();
    await page.goto(coursePath);
    await expect(page.getByText("1 of 5 lessons passed")).toBeVisible();
  }
});

test("no link ends on a page that does not exist, and nothing is announced that is not there", async ({ page }, { project }) => {
  test.skip(project.name === "phone", "The links are the same on every screen");
  await enterDemo(page, "Learner");
  const links = new Set<string>();
  for (const tab of ["", "?tab=courses", "?tab=tutorials"]) {
    await page.goto(`/learn${tab}`);
    await expect(page.getByRole("main").getByRole("heading", { level: 3 }).first()).toBeVisible();
    for (const link of await page.getByRole("main").getByRole("link").all()) links.add((await link.getAttribute("href"))!);
  }
  const wanted = [...courses.map(({ slug }) => `/learn/course/${slug}`), ...tutorials.map(({ slug }) => `/learn/tutorial/${slug}`)];
  expect([...links]).toEqual(expect.arrayContaining(wanted));
  for (const link of links) {
    await page.goto(link);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/^Loading/)).toHaveCount(0);
    await expect(page.getByRole("heading", { name: /does not exist/ })).toHaveCount(0);
    await expect(page.getByText(/not ready|not written|nobody has written|coming soon/i)).toHaveCount(0);
  }

  for (const [index, { slug }] of tutorials.entries()) {
    await page.goto(`/learn/tutorial/${index + 1}`);
    await expect(page).toHaveURL(`/learn/tutorial/${slug}`);
  }
  for (const nowhere of ["/learn/course/nothing", `${coursePath}/nothing`, "/learn/tutorial/7"]) {
    await page.goto(nowhere);
    await expect(page.getByRole("heading", { name: /does not exist/, level: 1 })).toBeVisible();
    const kind = nowhere.includes("tutorial") ? "tutorials" : "courses";
    await page.getByRole("link", { name: `See all ${kind}` }).click();
    await expect(page.getByRole("region", { name: kind })).toBeVisible();
  }
});

test("the pages of a learner fit every screen and have no accessibility problem", async ({ page }, { project }) => {
  test.skip(project.name === "phone", "It sets the sizes itself");
  await enterDemo(page, "Learner");
  for (const path of ["/learn", "/learn?tab=saved", coursePath]) {
    await page.goto(path);
    await expect(page.getByRole("main").getByRole("heading", { level: 3 }).first()).toBeVisible();
    await fitsEveryScreen(page);
  }
});

for (const course of courses) {
  test(`every lesson of ${course.title} fits every screen and has no accessibility problem`, async ({ page }, { project }) => {
    test.skip(project.name === "phone", "It sets the sizes itself");
    await enterDemo(page, "Learner");
    for (const lesson of course.lessons) {
      await openLesson(page, lesson, course);
      await choose(page, rightPlaces(lesson).map((place) => (place + 1) % 3));
      await check(page).click();
      await expect(quiz(page).getByText("0 of 3 answers are right")).toBeVisible();
      await fitsEveryScreen(page);
    }
  });
}

for (const tutorial of tutorials) {
  test(`the tutorial ${tutorial.title} fits every screen and has no accessibility problem`, async ({ page }, { project }) => {
    test.skip(project.name === "phone", "It sets the sizes itself");
    await page.goto(`/learn/tutorial/${tutorial.slug}`);
    await expect(page.getByRole("heading", { name: tutorial.title, level: 1 })).toBeVisible();
    await fitsEveryScreen(page);
  });
}

test("a tutorial is open for everyone, and its files and commands can be copied with the keyboard", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const { slug, sections } = tutorials[0]!;
  await page.goto("/learn?tab=tutorials");
  await page.getByRole("link", { name: tutorials[0]!.title }).press("Enter");
  await expect(page).toHaveURL(`/learn/tutorial/${slug}`);
  await expect(page.getByRole("button", { name: /^Save/ })).toHaveCount(0);

  const first = sections[0]!.content.find((step) => typeof step === "object" && "code" in step) as { code: string };
  await page.getByRole("button", { name: "Copy the commands" }).first().press("Enter");
  await expect(page.getByRole("status").filter({ hasText: "Copied" })).toHaveCount(1);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(first.code);
});

test("a saved tutorial stands on the list next to the saved courses", async ({ page }) => {
  await enterDemo(page, "Learner");
  await page.goto("/learn?tab=saved");
  const saved = page.getByRole("region", { name: "Saved" }).getByRole("listitem").filter({ has: page.getByRole("heading") });
  await expect(saved).toHaveCount(2);
  await page.goto(`/learn/tutorial/${tutorials[0]!.slug}`);
  const save = page.getByRole("button", { name: `Save ${tutorials[0]!.title}` });
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await save.press("Enter");
  await expect(save).toHaveAttribute("aria-pressed", "false");
  await page.goto("/learn?tab=saved");
  await expect(saved).toHaveCount(1);
  await expect(saved.getByRole("link", { name: courses[1]!.title })).toBeVisible();
});

test("the lessons and their tools are loaded only when somebody opens them", async ({ page }) => {
  const scripts: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "script") scripts.push(new URL(request.url()).pathname);
  });
  for (const path of ["/", "/practice", "/leaderboard"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  expect(scripts.filter((path) => /Learn|Course|Lesson|Tutorial|Visualizer/.test(path))).toEqual([]);
  await openLesson(page, first);
  expect(scripts.some((path) => path.includes("LessonPage"))).toBe(true);
  expect(scripts.some((path) => path.includes("TutorialPage"))).toBe(false);
});
