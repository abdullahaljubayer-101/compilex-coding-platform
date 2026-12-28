import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { problems } from "../../backend/content/problems/index.ts";
import { demoSubmissions } from "../../backend/content/demo-history.ts";
import { answersFor } from "../../backend/tests/judge/problems/index.ts";
import { account, enterDemo, signUp } from "../account.ts";
import { takeScreenshot } from "../screenshot.ts";
import { expect, test } from "../test.ts";

const editor = (page: Page) => page.getByRole("textbox", { name: /^Code in/ });
const result = (page: Page) => page.getByRole("region", { name: "Result", exact: true });
const past = (page: Page) => page.getByRole("region", { name: "Your past answers" });
const submit = (page: Page) => page.getByRole("button", { name: "Submit" }).click();
const rightAnswer = (slug: string, language = "javascript") => answersFor[slug]!.right.find((answer) => answer.language === language)!.code;

async function write(page: Page, code: string) {
  await editor(page).click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText(code);
}

async function open(page: Page, slug: string, title: string) {
  await page.goto(`/practice/problem/${slug}`);
  await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();
  await expect(editor(page)).toBeVisible();
}

async function fitsEveryScreen(page: Page) {
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect([width, await page.evaluate(() => document.documentElement.scrollWidth)]).toEqual([width, width]);
  }
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(" | ")}`)).toEqual([]);
}

test("a visitor without an account writes an answer, enters the demo and solves the problem", async ({ page }, { project }) => {
  await page.goto("/practice");
  await page.getByRole("link", { name: "Parse a Query String", exact: true }).last().click();
  await expect(page.getByRole("heading", { name: "Parse a Query String", level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit" })).toHaveCount(0);
  await write(page, "const parseQuery = () => ({});");
  await page.getByRole("main").getByRole("link", { name: "Try the demo" }).click();
  await page.getByRole("button", { name: /^Learner/ }).click();
  await expect(page).toHaveURL("/practice/problem/parse-a-query-string");
  await expect(editor(page)).toHaveText("const parseQuery = () => ({});");
  await expect(past(page)).toContainText("Every answer that you submit is kept here");

  await submit(page);
  await expect(result(page).getByText("Wrong answer")).toBeVisible();
  await expect(result(page).getByRole("group", { name: /^Input of test/ })).toContainText("parseQuery(");
  await expect(past(page).getByRole("button", { name: /Wrong answer/ })).toBeVisible();
  await expect(page.getByText("Started", { exact: true })).toBeVisible();

  await write(page, rightAnswer("parse-a-query-string"));
  await page.getByRole("button", { name: "Run the examples" }).click();
  await expect(result(page).getByText("The examples are right")).toBeVisible();
  await submit(page);
  await expect(result(page).getByText("Accepted")).toBeVisible();
  // 100 in the week in which this problem is the challenge.
  await expect(result(page).getByText(/^\+(50|100) XP$/)).toBeVisible();
  await expect(result(page).getByRole("group")).toHaveCount(0);
  await expect(page.getByText("Solved", { exact: true }).first()).toBeVisible();
  await expect(past(page).getByRole("listitem")).toHaveCount(2);
  await takeScreenshot(page, `screenshots/problem-accepted-${project.name}.png`);

  // The same answer again uses no machine and no run.
  const left = await page.getByText(/runs left today/).textContent();
  await submit(page);
  await expect(result(page).getByText("Solved again")).toBeVisible();
  await expect(result(page).getByText("This is the saved result")).toBeVisible();
  await expect(page.getByText(/runs left today/)).toHaveText(left!);
  await expect(past(page).getByRole("listitem")).toHaveCount(2);
  await past(page).getByRole("button", { name: /Accepted/ }).click();
  await expect(past(page).getByRole("group", { name: "Your code" })).toContainText("parseQuery");

  await page.getByRole("link", { name: "Practice" }).last().click();
  const progress = page.getByRole("region", { name: "Your progress" });
  await expect(progress).toContainText(`4 of ${problems.length}`);
  await expect(progress).toContainText(/2[27]0/);
});

test("the first right answer of a new account tells about the new level and the new badge", async ({ page }, { project }) => {
  await signUp(page, `first-${project.name}-${Date.now()}@example.com`);
  await expect(account(page)).toBeVisible();
  await open(page, "three-sum", "Three Sum");
  await page.getByLabel("Language").selectOption("javascript");
  await write(page, rightAnswer("three-sum"));
  await submit(page);
  await expect(result(page)).toContainText("You have reached level 2!", { timeout: 20_000 });
  await expect(result(page)).toContainText("New badge: First Solve");
  await takeScreenshot(page, `screenshots/problem-first-solve-${project.name}.png`);

  await result(page).getByRole("link", { name: "See all your badges" }).click();
  const badges = page.getByRole("region", { name: "Badges" }).getByRole("listitem");
  await expect(badges.filter({ hasText: "First Solve" })).not.toContainText("not earned yet");
  await expect(badges.filter({ hasText: "not earned yet" })).toHaveCount((await badges.count()) - 1);
});

test("a button on small screens leads from the text to the editor", async ({ page }, { project }) => {
  const button = page.getByRole("button", { name: "Go to the editor" });
  await open(page, "two-sum", "Two Sum");
  if (project.name === "desktop") {
    // Both stand next to each other there.
    await expect(button).toBeHidden();
    await expect(editor(page)).toBeInViewport();
    return;
  }
  await expect(button).toBeInViewport({ ratio: 1 });
  await expect(editor(page)).not.toBeInViewport();
  await takeScreenshot(page, `screenshots/problem-start-${project.name}.png`);
  await button.click();
  await expect(page.getByLabel("Language")).toBeInViewport({ ratio: 1 });
  await expect(editor(page)).toBeInViewport();
  // The keyboard goes on from there too.
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Language")).toBeFocused();

  await enterDemo(page, "Employer");
  await page.goto("/practice/problem/two-sum");
  await expect(page.getByRole("heading", { name: "Only learners solve problems" })).toBeVisible();
  await expect(button).toHaveCount(0);
});

test("a query is solved with tables on the page, and the mistake is easy to find", async ({ page }, { project }) => {
  await enterDemo(page, "Learner");
  await open(page, "sql-optimization", "SQL Optimization");
  await expect(page.getByRole("table").first()).toBeVisible();
  await expect(page.getByLabel("Language").getByRole("option")).toHaveText(["SQL"]);
  await submit(page);
  await expect(result(page).getByText("Wrong answer")).toBeVisible();
  await expect(result(page).getByRole("table")).toHaveCount(2);
  await takeScreenshot(page, `screenshots/problem-query-${project.name}.png`);
  await write(page, rightAnswer("sql-optimization", "sql"));
  await submit(page);
  await expect(result(page).getByText("Accepted")).toBeVisible();
});

test("a problem of functions shows long examples in a readable way", async ({ page }, { project }) => {
  await enterDemo(page, "Learner");
  await open(page, "restful-api", "RESTful API");
  await expect(page.getByRole("group", { name: "Input of example 1" })).toContainText("handleRequests(");
  for (let hint = 0; hint < 5; hint++) await page.getByRole("button", { name: /^Show (a|the next) hint/ }).click();
  await expect(page.getByText("These are all hints.")).toBeVisible();
  await takeScreenshot(page, `screenshots/problem-function-${project.name}.png`);
});

test("the same code as before does not count for the streak, and the page says what does", async ({ page }, { project }) => {
  await enterDemo(page, "Learner");
  await open(page, "format-a-relative-time", "Format a Relative Time");
  const before = demoSubmissions.find(({ slug }) => slug === "format-a-relative-time")!.code;
  await write(page, `${before.replaceAll("  ", "    ")}\n`);
  await submit(page);
  await expect(result(page).getByText("Solved again")).toBeVisible();
  await expect(result(page).getByText("Today does not count for your streak yet")).toBeVisible();
  await takeScreenshot(page, `screenshots/problem-same-code-${project.name}.png`);

  await write(page, `const minute = 60;\n${before.replace("distance < 60)", "distance < minute)")}`);
  await submit(page);
  await expect(result(page).getByText("Solved again")).toBeVisible();
  await expect(result(page).getByText("Today does not count for your streak yet")).toHaveCount(0);
  await page.goto("/practice");
  await expect(page.getByRole("region", { name: "Your progress" })).toContainText("You have practiced today");
});

test("the code is kept in the account, for each language, and Start again throws it away", async ({ page }) => {
  await enterDemo(page, "Learner");
  await open(page, "linked-list", "Linked List");
  await page.getByLabel("Language").selectOption("JavaScript");
  await write(page, "// my idea in JavaScript");
  await expect(page.getByText("Your code is saved.")).toBeVisible();
  await page.getByLabel("Language").selectOption("C++");
  await write(page, "// my idea in C++");
  // Leaving at once must not lose the last words.
  await page.getByRole("main").getByRole("link", { name: "Practice", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Practice", level: 1 })).toBeVisible();
  await page.waitForTimeout(500);

  // Like another device: nothing is left in this tab.
  await page.evaluate(() => sessionStorage.clear());
  await open(page, "linked-list", "Linked List");
  await expect(editor(page)).toHaveAccessibleName("Code in C++");
  await expect(editor(page)).toHaveText("// my idea in C++");
  await page.getByLabel("Language").selectOption("JavaScript");
  await expect(editor(page)).toHaveText("// my idea in JavaScript");

  await page.getByRole("button", { name: "Start again" }).click();
  await expect(editor(page)).not.toContainText("my idea");
  await expect(page.getByText("Your code is saved.")).toBeVisible();
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await expect(editor(page)).toHaveText("// my idea in C++");
  await page.getByLabel("Language").selectOption("JavaScript");
  await expect(editor(page)).not.toContainText("my idea");
});

test("the page says when the code could not be saved, and saves it later", async ({ page }) => {
  await enterDemo(page, "Learner");
  await open(page, "linked-list", "Linked List");
  await page.route("**/drafts/**", (route) => route.abort());
  await write(page, "# first");
  await expect(page.getByText("Your code is not saved in your account yet.")).toBeVisible();
  await page.unroute("**/drafts/**");
  await page.reload();
  // The tab still had it.
  await expect(editor(page)).toHaveText("# first");
  await expect(page.getByText("Your code is saved.")).toBeVisible();
});

test("search, filters, lists and bookmarks work, and the address keeps them", async ({ page }, { project }) => {
  await enterDemo(page, "Learner");
  await page.goto("/practice");
  const cards = page.getByRole("region", { name: "Problems" }).getByRole("listitem").filter({ has: page.getByRole("heading", { level: 3 }) });
  await expect(cards).toHaveCount(problems.length);
  await expect(page.getByRole("region", { name: "Challenge of the week" })).toContainText("It ends on ");
  await takeScreenshot(page, `screenshots/practice-demo-${project.name}.png`);
  if (project.name === "phone") {
    // The list is long, so its end leads back to the search and the filters.
    await page.getByRole("button", { name: "Back to the search" }).click();
    await expect(page.getByRole("searchbox")).toBeInViewport({ ratio: 1 });
    await expect(page.getByLabel("Category")).toBeInViewport({ ratio: 1 });
  }

  await page.getByRole("searchbox").pressSequentially("binary tree");
  await expect(page.getByRole("searchbox")).toHaveValue("binary tree");
  await expect(cards).toHaveCount(1);
  await expect(page).toHaveURL("/practice?search=binary+tree");
  await page.getByRole("banner").getByRole("link", { name: project.name === "phone" ? /^CompileX/ : "Practice" }).click();
  if (project.name === "phone") await page.goBack();
  else await expect(page.getByRole("searchbox")).toHaveValue("");
  await page.getByRole("searchbox").fill("");
  await page.getByLabel("Difficulty").selectOption("Hard");
  await page.getByLabel("Category").selectOption("Database");
  await expect(cards).toHaveCount(1);
  await expect(page).toHaveURL("/practice?difficulty=hard&category=database");
  await page.reload();
  await expect(cards.getByRole("heading")).toHaveText("SQL Optimization");
  await page.getByRole("searchbox").fill("nothing like this");
  await page.getByRole("button", { name: "Clear the search and the filters" }).click();
  await expect(cards).toHaveCount(problems.length);

  await page.getByRole("button", { name: "Completed" }).click();
  await expect(cards).toHaveCount(3);
  await page.getByRole("button", { name: "Recommended" }).click();
  await expect(cards).toHaveCount(4);
  await page.getByRole("button", { name: "Bookmarked" }).click();
  await expect(cards).toHaveCount(2);
  await cards.first().getByRole("button", { name: /^Bookmark/ }).click();
  await expect(cards).toHaveCount(1);
  await cards.first().getByRole("button", { name: /^Bookmark/ }).click();
  await expect(page.getByText("No bookmarks yet")).toBeVisible();
  await page.getByRole("button", { name: "All", exact: true }).click();
  await page.getByRole("button", { name: "Bookmark Two Sum" }).click();
  await expect(page.getByRole("button", { name: "Bookmark Two Sum" })).toHaveAttribute("aria-pressed", "true");

  await cards.filter({ hasText: "Two Sum" }).getByRole("link").click();
  await expect(page.getByRole("button", { name: "Bookmark Two Sum" })).toHaveAttribute("aria-pressed", "true");
  // The history that every demo visit starts with.
  await expect(past(page).getByText("Sample")).toHaveCount(2);
});

test("two visitors at the same time see nothing of each other", async ({ page, browser }, { project }) => {
  test.skip(project.name === "phone", "Once is enough");
  await enterDemo(page, "Learner");
  const context = await browser.newContext({ extraHTTPHeaders: { "X-Real-Ip": "10.200.0.1" } });
  const other = await context.newPage();
  await enterDemo(other, "Learner");
  await open(other, "three-sum", "Three Sum");
  const solvers = await other.getByRole("heading", { name: /^Solved by/ }).textContent();

  await open(page, "three-sum", "Three Sum");
  await page.getByLabel("Language").selectOption("JavaScript");
  await write(page, rightAnswer("three-sum"));
  await submit(page);
  await expect(result(page).getByText("Accepted")).toBeVisible();
  await expect(page.getByText("Your code is saved.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Demo Learner" })).toBeVisible();

  await other.reload();
  await expect(other.getByRole("heading", { name: /^Solved by/ })).toHaveText(solvers!);
  await expect(other.getByRole("link", { name: "Demo Learner" })).toHaveCount(0);
  await expect(past(other).getByRole("listitem")).toHaveCount(0);
  await other.getByLabel("Language").selectOption("JavaScript");
  await expect(editor(other)).toContainText("Write your answer here");
  await context.close();
});

test("an employer can read a problem, and goes on as a learner with one click", async ({ page }, { project }) => {
  await enterDemo(page, "Employer");
  await page.goto("/practice/problem/two-sum");
  await expect(page.getByRole("heading", { name: "Only learners solve problems" })).toBeVisible();
  await expect(editor(page)).toHaveCount(0);
  await takeScreenshot(page, `screenshots/problem-employer-${project.name}.png`);
  await page.getByRole("button", { name: "Go on as a learner" }).click();
  await expect(editor(page)).toBeVisible();
  await expect(past(page).getByRole("listitem")).toHaveCount(2);
});

test("an address of a problem that does not exist says so, also an old one", async ({ page }) => {
  await page.goto("/practice/problem/1");
  await expect(page.getByRole("heading", { name: "This problem does not exist" })).toBeVisible();
  await page.getByRole("link", { name: "See all problems" }).click();
  await expect(page).toHaveURL("/practice");
});

for (const [slug, title] of [["two-sum", "Two Sum"], ["employees-by-department", "Employees by Department"], ["restful-api", "RESTful API"]] as const) {
  test(`the problem ${slug} fits every screen with a result and an open answer`, async ({ page }, { project }) => {
    test.skip(project.name === "phone", "It sets the sizes itself");
    await enterDemo(page, "Learner");
    await open(page, slug, title);
    await page.keyboard.press("Tab");
    await editor(page).focus();
    await page.keyboard.press("ControlOrMeta+Enter");
    await expect(result(page).getByText(/Wrong answer|The examples are right/)).toBeVisible();
    await submit(page);
    await expect(result(page).getByText("Wrong answer")).toBeVisible();
    await past(page).getByRole("button").first().click();
    await expect(past(page).getByRole("group", { name: "Your code" })).toBeVisible();
    await page.getByRole("button", { name: /^Show a hint/ }).click();
    await fitsEveryScreen(page);
  });
}

test("the practice page of a demo visit fits every screen", async ({ page }, { project }) => {
  test.skip(project.name === "phone", "It sets the sizes itself");
  await enterDemo(page, "Learner");
  await page.goto("/practice");
  await expect(page.getByRole("region", { name: "Your progress" })).toContainText(`3 of ${problems.length}`);
  await fitsEveryScreen(page);
});
