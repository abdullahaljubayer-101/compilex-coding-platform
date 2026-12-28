import type { Page } from "@playwright/test";
import { algorithms } from "../../frontend/src/features/visualizer/algorithms.ts";
import { enterDemo } from "../account.ts";
import { fitsEveryScreen } from "../fits.ts";
import { takeScreenshot } from "../screenshot.ts";
import { expect, test } from "../test.ts";

const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const stage = (page: Page, name = "Bubble sort") => page.getByRole("region", { name, exact: true });
const position = (page: Page) => page.getByText(/^Step \d+ of \d+$/);
const picture = (page: Page) => page.getByRole("main").getByRole("img");

async function open(page: Page, id = "bubble-sort") {
  await page.goto(`/visualizer?algorithm=${id}`);
  await expect(page.getByRole("heading", { name: "Visualizer", level: 1 })).toBeVisible();
  await expect(position(page)).toBeVisible();
}

test("everybody finds it from the learning page and steps forward and back", async ({ page }) => {
  await page.goto("/learn");
  await page.getByRole("link", { name: "Open the visualizer" }).click();
  await expect(page).toHaveURL("/visualizer");
  await expect(position(page)).toHaveText(/^Step 1 of/);
  await expect(picture(page)).toHaveAccessibleName("The numbers now: 5, 2, 9, 1, 7, 4");
  await expect(page.getByRole("button", { name: "Back", exact: true })).toBeDisabled();

  await press(page, "Forward");
  await expect(stage(page)).toContainText("5 is bigger than 2, so they have to change places.");
  await press(page, "Forward");
  await expect(picture(page)).toHaveAccessibleName("The numbers now: 2, 5, 9, 1, 7, 4");
  await press(page, "Back");
  await expect(picture(page)).toHaveAccessibleName("The numbers now: 5, 2, 9, 1, 7, 4");
  await press(page, "Forward");
  await press(page, "Restart");
  await expect(position(page)).toHaveText(/^Step 1 of/);
});

test("it plays, stops for a pause, and ends with the numbers in order", async ({ page }) => {
  await open(page, "quick-sort");
  await page.getByLabel("Speed").selectOption("Fast");
  await press(page, "Play");
  await expect(position(page)).toHaveText(/^Step [3-9] of/);
  await press(page, "Pause");
  const stopped = await position(page).textContent();
  await page.waitForTimeout(1_000);
  await expect(position(page)).toHaveText(stopped!);

  await press(page, "Play");
  await expect(stage(page, "Quick sort")).toContainText("All numbers are in order.", { timeout: 20_000 });
  await expect(picture(page)).toHaveAccessibleName("The numbers now: 1, 2, 4, 5, 7, 9");
  // At the end it can begin again.
  await press(page, "Play");
  await expect(position(page)).toHaveText(/^Step [1-3] of/);
});

test("own numbers are used, wrong ones get a clear message, and nothing leaves the browser", async ({ page }, { project }) => {
  await open(page);
  await page.waitForLoadState("networkidle");
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));

  const numbers = page.getByLabel("Numbers", { exact: true });
  for (const [text, message] of [
    ["", "Write some numbers first"],
    ["5, two", '"two" is not one of them'],
    ["5, 100", '"100" is not one of them'],
    ["5", "Write at least 2"],
    ["1 2 3 4 5 6 7 8 9 10 11 12 13", "These are 13 numbers. Use at most 12"],
    ["5 ".repeat(1_000), "This is too long"],
    ["<script>alert(1)</script>", '"<script>aler..." is not one of them'],
  ] as const) {
    await numbers.fill(text);
    await press(page, "Show it");
    await expect(numbers).toHaveAccessibleDescription(new RegExp(message.replaceAll(/[.()]/g, "\\$&")));
    await expect(numbers).toBeFocused();
    // The picture stays as it was.
    await expect(picture(page)).toHaveAccessibleName("The numbers now: 5, 2, 9, 1, 7, 4");
  }
  await takeScreenshot(page, `screenshots/visualizer-wrong-input-${project.name}.png`);

  await numbers.fill("30 10 20");
  await press(page, "Show it");
  await expect(picture(page)).toHaveAccessibleName("The numbers now: 30, 10, 20");
  await expect(picture(page)).toBeInViewport({ ratio: 1 });
  // Another way to sort goes on with the same numbers.
  await press(page, "Merge sort");
  await expect(page).toHaveURL("/visualizer?algorithm=merge-sort");
  await expect(picture(page)).toHaveAccessibleName("The numbers now: 30, 10, 20");
  await press(page, "Use the example again");
  await expect(picture(page)).toHaveAccessibleName("The numbers now: 5, 2, 9, 1, 7, 4");
  expect(requests).toEqual([]);
});

test("binary search wants numbers in order and helps with that", async ({ page }) => {
  await open(page, "binary-search");
  await page.getByLabel("Numbers, from small to big").fill("9 3 7");
  await page.getByLabel("Number to find").fill("4");
  await press(page, "Show it");
  await expect(page.getByText("works only when the numbers are in order")).toBeVisible();
  await press(page, "Put the numbers in order");
  await expect(page.getByLabel("Numbers, from small to big")).toHaveValue("3, 7, 9");
  await press(page, "Show it");
  while (!(await page.getByRole("button", { name: "Forward", disabled: true }).isVisible())) await press(page, "Forward");
  await expect(stage(page, "Binary search")).toContainText("4 is not in the list.");
});

test("the graphs take own connections and tell what cannot be reached", async ({ page }) => {
  await open(page, "breadth-first");
  await page.getByLabel("Connections", { exact: true }).fill("A-B, C");
  await press(page, "Show it");
  await expect(page.getByText('"C" is something else')).toBeVisible();
  await page.getByLabel("Connections", { exact: true }).fill("a-b, b-c, x-y");
  await page.getByLabel("Begin at").fill("z");
  await press(page, "Show it");
  await expect(page.getByText("There is no point \"Z\"")).toBeVisible();
  await page.getByLabel("Begin at").fill("a");
  await press(page, "Show it");
  while (!(await page.getByRole("button", { name: "Forward", disabled: true }).isVisible())) await press(page, "Forward");
  await expect(stage(page, "Breadth first (BFS)")).toContainText("We have visited A, B, C, in this order. There is no way from A to X, Y.");
});

test("it works with the keyboard only", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Bubble sort" }).focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Quick sort" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(stage(page, "Quick sort")).toBeVisible();

  const focused = async (name: string) => {
    for (let presses = 0; presses < 12; presses++) {
      if (await page.evaluate((wanted) => document.activeElement?.textContent?.trim() === wanted || (document.activeElement as HTMLInputElement).name === wanted, name)) return;
      await page.keyboard.press("Tab");
    }
    throw new Error(`The keyboard does not reach ${name}`);
  };
  await focused("Forward");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  await expect(position(page)).toHaveText(/^Step 3 of/);
  await page.keyboard.press("Shift+Tab");
  for (let presses = 0; presses < 3; presses++) await page.keyboard.press("Enter");
  // Back stays in reach at the first step, so the focus does not get lost.
  await expect(position(page)).toHaveText(/^Step 1 of/);
  await expect(page.getByRole("button", { name: "Back", exact: true })).toBeFocused();

  await focused("numbers");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("3 2 1");
  await page.keyboard.press("Enter");
  await expect(picture(page)).toHaveAccessibleName("The numbers now: 3, 2, 1");
  await expect(page.getByText("The picture starts again with this input.")).toBeVisible();
});

test("nothing slides for people who do not want things to move", async ({ page }) => {
  const moving = () => page.locator("main svg[role=img] g").first().evaluate((bar) => getComputedStyle(bar).transitionProperty);
  await open(page);
  expect(await moving()).toContain("transform");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await moving()).toBe("none");
  await press(page, "Forward");
  await press(page, "Forward");
  await expect(picture(page)).toHaveAccessibleName("The numbers now: 2, 5, 9, 1, 7, 4");
});

for (const { id, label, kind } of algorithms) {
  test(`${label} fits every screen and has no accessibility problem`, async ({ page }, { project }) => {
    await open(page, id);
    if (kind === "sort") {
      await page.getByLabel("Numbers", { exact: true }).fill("99 12 45 7 88 31 64 5 50 23 76 10");
      await press(page, "Show it");
    }
    for (let step = 0; step < (kind === "search" ? 3 : 6); step++) await press(page, "Forward");
    await takeScreenshot(page, `screenshots/visualizer-${id}-${project.name}.png`);
    if (project.name === "desktop") await fitsEveryScreen(page);
  });
}

test("it also works inside the demo, in every role", async ({ page }) => {
  for (const role of ["Learner", "Employer", "Admin"] as const) {
    await enterDemo(page, role);
    await open(page, "depth-first");
    await press(page, "Forward");
    await expect(stage(page, "Depth first (DFS)")).toContainText("We visit A.");
  }
});
