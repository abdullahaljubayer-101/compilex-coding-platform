import type { Page } from "@playwright/test";
import { answersFor } from "../../backend/tests/judge/problems/index.ts";
import { courses } from "../../backend/content/courses/index.ts";
import { expect, test } from "../test.ts";

/** These tests only click, like a visitor who was sent a link to the site. They type no address after the first one. */
test.describe.configure({ timeout: 60_000 });
test.use({ actionTimeout: 10_000 });

type Role = "Learner" | "Employer" | "Admin";

const judged = { timeout: 20_000 };
const things = (page: Page) => page.getByRole("region", { name: "Things to try" });
const heading = (page: Page, name: string | RegExp) => page.getByRole("heading", { name });
const region = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const editor = (page: Page) => page.getByRole("textbox", { name: /^Code in/ });

async function start(page: Page, role: Role) {
  await page.goto("/");
  await region(page, "One story, and you play every side").getByRole("button", { name: new RegExp(`^${role}`) }).click();
  await expect(things(page)).toBeVisible();
}

/** Back over the home page to the first page of the role, and from there to something in the list. */
async function next(page: Page, thing: string) {
  await backToTheList(page);
  await things(page).getByRole("link", { name: thing }).click();
}
async function backToTheList(page: Page) {
  await page.getByRole("banner").getByRole("link", { name: "CompileX" }).click();
  await page.getByRole("link", { name: "Go on where you were" }).click();
  await expect(things(page)).toBeVisible();
}

async function write(page: Page, code: string) {
  await editor(page).click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText(code);
}

test("a learner solves, runs, learns, watches, asks, follows and applies", async ({ page }) => {
  await start(page, "Learner");

  await next(page, "Solve a problem");
  await expect(editor(page)).not.toHaveText("");
  await page.getByLabel("Language").selectOption("JavaScript");
  await write(page, answersFor["three-sum"]!.right.find(({ language }) => language === "javascript")!.code);
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(region(page, "Result").getByText("Accepted")).toBeVisible(judged);

  await next(page, "Run your own code");
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(region(page, "Result").getByRole("group", { name: "Output" })).toHaveText("Hello, CompileX!", judged);

  await next(page, "Go on with a course");
  await page.getByRole("link", { name: "Lists and loops" }).click();
  const { quiz } = courses.find(({ slug }) => slug === "introduction-to-python")!.lessons.find(({ title }) => title === "Lists and loops")!;
  for (const [index, { options }] of quiz.entries()) {
    const answers = region(page, "Quiz").locator("fieldset").nth(index).getByRole("radio");
    await answers.nth(options.findIndex(({ isRight }) => isRight)).check();
  }
  await region(page, "Quiz").getByRole("button", { name: /^Check/ }).click();
  await expect(region(page, "Quiz").getByText("Passed: +10 XP")).toBeVisible();

  await next(page, "Watch an algorithm");
  await page.getByRole("button", { name: "Forward", exact: true }).click();
  await expect(page.getByText("5 is bigger than 2, so they have to change places.")).toBeVisible();

  await next(page, "Ask the assistant");
  await page.getByLabel("I have read this, and I am 18 or older").check();
  await page.getByRole("button", { name: "Agree and go on" }).click();
  await page.getByRole("button", { name: "How do I read Big O notation?" }).click();
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByRole("list", { name: "Conversation" }).getByText("Answered by")).toBeVisible();

  await next(page, "Compare yourself");
  await page.getByRole("link", { name: "Lucas Meyer" }).click();
  await page.getByRole("button", { name: "Follow Lucas Meyer" }).click();
  await expect(page.getByRole("button", { name: "Unfollow Lucas Meyer" })).toBeVisible();

  await next(page, "Apply for a job");
  await page.getByRole("link", { name: "Mobile Developer" }).click();
  await page.getByRole("button", { name: "Send the application" }).click();
  await expect(region(page, "Your application").getByText("Received")).toBeVisible();

  await next(page, "See your profile");
  await expect(heading(page, "Demo Learner")).toBeVisible();
  await expect(page.getByText("follows 5 people")).toBeVisible();
  await expect(region(page, "Solved last").getByRole("link", { name: "Three Sum" })).toBeVisible();
});

test("an employer answers an application, posts a job and presents a company", async ({ page }) => {
  await start(page, "Employer");

  await next(page, "Answer an application");
  await page.getByRole("button", { name: "Interview" }).first().click();
  await expect(page.getByRole("button", { name: "Interview" }).first()).toHaveAttribute("aria-pressed", "true");

  await next(page, "Post a job");
  await page.getByLabel("Title").fill("Cloud Counter");
  await page.getByLabel("Place").fill("Chattogram");
  await page.getByLabel("Skills").fill("Counting");
  await page.getByLabel("Description").fill("You count clouds from a comfortable chair, and write down how many there were.");
  await page.getByRole("button", { name: "Send for approval" }).click();
  await expect(heading(page, "Cloud Counter")).toBeVisible();

  await next(page, "Look at the job board");
  await expect(heading(page, "Junior Backend Developer")).toBeVisible();
  await expect(heading(page, "Cloud Counter")).toHaveCount(0);

  await next(page, "Present your company");
  await page.getByRole("button", { name: "Add your company" }).click();
  await page.getByLabel("Name of the company").fill("Rain Department");
  await page.getByLabel("What the company does").fill("We tell people in time that it will rain.");
  await page.getByRole("button", { name: "Send for approval" }).click();
  await expect(region(page, "Rain Department").getByText("Waits for approval")).toBeVisible();
});

test("an admin approves a company and its job, suspends somebody, changes a problem, and finds all of it in the audit log", async ({ page }) => {
  await start(page, "Admin");

  await next(page, "Approve a company");
  await page.getByRole("button", { name: "Approve: Noodle Compass Maps", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("1 company");
  await page.getByRole("button", { name: "Jobs", exact: true }).click();
  await page.getByRole("link", { name: "Map Data Trainee" }).click();
  await page.getByRole("button", { name: "Approve: Map Data Trainee", exact: true }).click();
  await expect(page.getByText("Online")).toBeVisible();

  await next(page, "Look after people");
  await page.getByRole("button", { name: "Manage: Emma Larsen" }).click();
  await page.getByRole("button", { name: "Suspend: Emma Larsen" }).click();
  await page.getByRole("button", { name: "Yes, suspend" }).click();
  await expect(page.getByText("Emma Larsen is suspended.")).toBeVisible();

  await next(page, "Change a problem");
  await page.getByLabel("Title", { exact: true }).fill("Two Prices");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("status", { name: "Saving" })).toHaveText("Saved.");

  await next(page, "Read the audit log");
  const entries = page.getByRole("main").getByRole("listitem");
  await expect(entries.nth(0)).toContainText("You changed");
  await expect(entries.nth(1)).toContainText("You suspended Emma Larsen");
  await expect(entries.nth(2)).toContainText("You approved the job");
});

test("the whole story, with nothing but the five steps of the list", async ({ page }) => {
  await start(page, "Learner");
  const step = async (name: string) => {
    await backToTheList(page);
    await things(page).getByRole("button", { name }).click();
  };

  await step("Post a job");
  await page.getByLabel("Title").fill("Lighthouse Keeper");
  await page.getByLabel("Place").fill("Sylhet");
  await page.getByLabel("Skills").fill("Light");
  await page.getByLabel("Description").fill("You keep the light on, and you write a small program that says when it is off.");
  await page.getByRole("button", { name: "Send for approval" }).click();
  await expect(heading(page, "Lighthouse Keeper")).toBeVisible();

  await step("Approve it");
  await page.getByRole("link", { name: "Lighthouse Keeper" }).click();
  await page.getByRole("button", { name: "Approve: Lighthouse Keeper", exact: true }).click();
  await expect(page.getByText("Online")).toBeVisible();

  await step("Find it and apply");
  await page.getByRole("link", { name: "Lighthouse Keeper" }).click();
  await page.getByLabel("A few words to the employer").fill("I am not afraid of the dark.");
  await page.getByRole("button", { name: "Send the application" }).click();
  await expect(region(page, "Your application").getByText("Received")).toBeVisible();

  await step("Read the CV and answer");
  await page.getByRole("link", { name: "Lighthouse Keeper" }).click();
  const application = region(page, "Demo Learner");
  await expect(application.getByText("I am not afraid of the dark.")).toBeVisible();
  const [cv] = await Promise.all([page.waitForEvent("download"), application.getByRole("button", { name: "Open the CV: Demo Learner" }).click()]);
  expect(cv.suggestedFilename()).toBe("sample-cv.pdf");
  await application.getByRole("button", { name: "Offer" }).click();
  await expect(application.getByRole("button", { name: "Offer" })).toHaveAttribute("aria-pressed", "true");

  await step("See the answer");
  await expect(region(page, "Lighthouse Keeper").getByText("Offer").first()).toBeVisible();
});
