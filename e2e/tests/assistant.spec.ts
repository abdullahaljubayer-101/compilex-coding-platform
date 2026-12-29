import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { enterDemo } from "../account.ts";
import { fitsEveryScreen } from "../fits.ts";
import { takeScreenshot } from "../screenshot.ts";
import { expect, test } from "../test.ts";

/** No AI is connected here. The stand-in of the API always gives the same answer. */
const testAnswer = "This is a test answer.";

async function agree(page: Page) {
  await page.getByLabel("I have read this, and I am 18 or older").check();
  await page.getByRole("button", { name: "Agree and go on" }).click();
}
const messages = (page: Page) => page.getByRole("list", { name: "Conversation" }).locator("> li");
const expectNoProblems = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

test("a visitor reads the notice, asks, goes on in the same chat and deletes it", async ({ page }, { project }) => {
  test.slow();
  await page.goto("/assistant");
  await expect(page.getByText("An example, written by us and not by an AI")).toBeVisible();
  await enterDemo(page, "Learner");
  await page.goto("/assistant");
  await expect(page.getByRole("heading", { name: "Before your first question" })).toBeVisible();
  await expect(page.getByLabel("Your question")).toHaveCount(0);
  await takeScreenshot(page, `screenshots/assistant-notice-${project.name}.png`);

  await page.getByRole("button", { name: "Agree and go on" }).click();
  await expect(page.getByLabel("I have read this")).toHaveAccessibleDescription("The assistant is only for people who are 18 or older");
  await agree(page);
  await expect(page.getByText("10 questions left today")).toBeVisible();
  await expectNoProblems(page);
  await takeScreenshot(page, `screenshots/assistant-start-${project.name}.png`);

  await page.getByRole("button", { name: "How do I read Big O notation?" }).click();
  await expect(page.getByLabel("Your question")).toHaveValue("How do I read Big O notation?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(messages(page)).toHaveCount(2);
  await expect(messages(page).last()).toContainText(testAnswer);
  // A screen reader reads the new answer, and the keyboard goes on from there.
  await expect(messages(page).last()).toBeFocused();
  await expect(page.getByText("9 questions left today")).toBeVisible();
  await expectNoProblems(page);

  await page.getByLabel("Your next question").fill("<img src=x onerror=alert(1)> **And** a [link](https://example.com)?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(messages(page)).toHaveCount(4);
  await expect(messages(page).last()).toBeFocused();
  await expect(messages(page).nth(2)).toContainText("<img src=x onerror=alert(1)> And a [link](https://example.com)?");
  await expect(messages(page).locator("img, a")).toHaveCount(0);
  await fitsEveryScreen(page);
  await takeScreenshot(page, `screenshots/assistant-chat-${project.name}.png`);

  const chats = page.getByRole("region", { name: "Your chats" });
  await expect(chats.getByRole("listitem")).toHaveCount(3);
  await chats.getByRole("button", { name: "Delete: How do I read Big O notation?" }).click();
  await chats.getByRole("button", { name: "Delete it" }).click();
  await expect(chats.getByRole("listitem")).toHaveCount(2);
  await expect(page.getByLabel("Your question")).toBeVisible();
  await chats.getByRole("link", { name: "Two Sum" }).click();
  await expect(page.getByText("The assistant does not write the solution here.")).toBeVisible();
});

test("code is explained, reviewed and converted, and the messages stand at the right inputs", async ({ page }, { project }) => {
  test.slow();
  await enterDemo(page, "Employer");
  await page.goto("/assistant");
  await agree(page);
  await page.getByRole("button", { name: "Convert code" }).click();
  await page.getByRole("button", { name: "Convert it" }).click();
  const code = page.getByRole("textbox", { name: "Your code" });
  await expect(code).toHaveAccessibleDescription("Put your code in here");
  await expect(code).toBeFocused();
  await code.fill("print(1)");
  await page.getByLabel("To", { exact: true }).selectOption("Python");
  await page.getByRole("button", { name: "Convert it" }).click();
  await expect(page.getByLabel("To", { exact: true })).toHaveAccessibleDescription(/another language/);
  await page.getByLabel("To", { exact: true }).selectOption("C++");
  await takeScreenshot(page, `screenshots/assistant-convert-${project.name}.png`);
  await page.getByRole("button", { name: "Convert it" }).click();
  await expect(messages(page).first()).toContainText("Please write this in C++.");

  for (const [tab, button, title] of [["Explain an error", "Explain it", "An error in Python"], ["Review my code", "Review it", "Review of my code"]] as const) {
    await page.getByRole("link", { name: "New chat" }).click();
    await page.getByRole("button", { name: tab }).click();
    await page.getByRole("textbox", { name: "Your code" }).fill("print(1");
    if (tab === "Explain an error") await page.getByLabel("The error message").fill("SyntaxError: '(' was never closed");
    await page.getByRole("button", { name: button }).click();
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
  }
});

test("a learner gets a hint next to the own code, and it stays when the language changes", async ({ page }, { project }) => {
  test.slow();
  await enterDemo(page, "Learner");
  await page.goto("/practice/problem/three-sum");
  const panel = page.getByRole("region", { name: "Assistant" });
  await panel.getByRole("button", { name: "Ask for a hint" }).click();
  await agree(page);
  await panel.getByLabel("What are you stuck on?").fill("It is too slow.");
  await panel.getByRole("button", { name: "Give me a hint" }).click();
  await expect(panel.getByRole("list", { name: "Hints" }).locator("> li")).toHaveCount(1);
  await expect(panel.getByRole("list", { name: "Hints" }).locator("> li")).toBeFocused();
  await expect(panel.getByText(testAnswer)).toBeVisible();
  await takeScreenshot(page, `screenshots/assistant-hint-${project.name}.png`);
  await panel.getByRole("button", { name: "Give me another hint" }).click();
  await expect(panel.getByRole("list", { name: "Hints" }).locator("> li")).toHaveCount(2);
  await expect(panel.getByRole("list", { name: "Hints" }).locator("> li").last()).toBeFocused();
  await page.getByLabel("Language").selectOption("JavaScript");
  await expect(panel.getByText(testAnswer).last()).toBeVisible();
  await panel.getByRole("link", { name: "Open the whole chat" }).click();
  await expect(messages(page).first()).toContainText("It is too slow.");
});

test("the page says when the assistant works again, and the question stays", async ({ page }, { project }) => {
  await enterDemo(page, "Learner");
  await page.goto("/assistant");
  await agree(page);
  const message = "The free AI credit of the demo is used up for now. Please try again in 3 hours.";
  let isUsedUp = false;
  await page.route("**/api/assistant/messages", (route) => {
    isUsedUp = true;
    return route.fulfill({ status: 503, json: { error: { code: "assistant_used_up", message, requestId: "test" } } });
  });
  await page.route("**/api/assistant/status", async (route) => {
    const answer = await route.fetch();
    const status = (await answer.json()) as object;
    const waiting = { state: "waiting", message, backAt: new Date(Date.now() + 3 * 60 * 60_000).toISOString(), leftToday: 0 };
    return route.fulfill({ response: answer, json: isUsedUp ? { ...status, ...waiting } : status });
  });
  await page.getByLabel("Your question").fill("What is a queue?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText(/used up for now\. Please try again in 3 hours\.It works again on .+, and the rest of the site works as usual\.$/);
  await expect(page.getByText(message)).toHaveCount(1);
  await expect(page.getByLabel("Your question")).toHaveValue("What is a queue?");
  await expect(page.getByRole("button", { name: "Ask", exact: true })).toBeDisabled();
  await takeScreenshot(page, `screenshots/assistant-used-up-${project.name}.png`);
});

test("without any company, the page says that there is no assistant here", async ({ page }) => {
  await enterDemo(page, "Learner");
  await page.route("**/api/assistant/status", (route) =>
    route.fulfill({ json: { state: "off", message: "The assistant is not available here right now.", backAt: null, hasAgreed: true, leftToday: 10, perDay: 10 } }),
  );
  await page.goto("/assistant");
  await expect(page.getByText("The assistant is not available here right now.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ask", exact: true })).toBeDisabled();
  await expect(page.getByText("An example, written by us and not by an AI")).toBeVisible();
});
