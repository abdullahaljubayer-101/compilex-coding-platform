import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { enterDemo } from "../account.ts";
import { takeScreenshot } from "../screenshot.ts";
import { expect, test } from "../test.ts";

const editor = (page: Page) => page.getByRole("textbox", { name: /^Code in/ });
const result = (page: Page) => page.getByRole("region", { name: "Result", exact: true });

async function write(page: Page, code: string) {
  await editor(page).click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText(code);
}

test("a demo visitor solves a task: starter code, wrong answer, right answer, saved result", async ({ page }, { project }) => {
  await page.goto("/compiler");
  await page.getByRole("link", { name: /^Sum of a list/ }).click();
  await expect(page.getByRole("heading", { name: "Sum of a list", level: 1 })).toBeVisible();
  await expect(page.getByText("8 more tests are hidden")).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Try the demo" }).click();
  await page.getByRole("button", { name: /^Learner/ }).click();
  await expect(page).toHaveURL("/compiler/sum-of-a-list");

  await page.getByRole("button", { name: "Submit" }).click();
  await expect(result(page).getByText("Wrong answer")).toBeVisible();
  await expect(result(page)).toContainText(/\d+ of 11 tests passed/);
  await expect(result(page).getByRole("region", { name: "Your output" })).toHaveText("0\n");
  await takeScreenshot(page, `screenshots/task-wrong-${project.name}.png`);

  await write(page, "input()\nprint(sum(map(int, input().split())))");
  await page.getByRole("button", { name: "Run the examples" }).click();
  await expect(result(page).getByText("The examples are right")).toBeVisible();
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(result(page).getByText("Accepted")).toBeVisible();
  await expect(result(page)).toContainText("All 11 tests passed");
  // Hidden tests show their number and nothing else.
  await expect(result(page).getByRole("listitem").filter({ hasText: "hidden" })).toHaveCount(8);
  await expect(result(page).getByRole("region")).toHaveCount(0);
  const left = page.getByText(/runs left today/);
  const before = await left.textContent();
  await takeScreenshot(page, `screenshots/task-accepted-${project.name}.png`);

  await page.getByRole("button", { name: "Submit" }).click();
  await expect(result(page).getByText("This is the saved result")).toBeVisible();
  await expect(left).toHaveText(before!);
});

for (const { slug, title, right } of [
  { slug: "remove-repeats", title: "Remove repeats", right: "const removeRepeats = (tags) => tags.filter((tag, index) => tags.findIndex((other) => other.toLowerCase() === tag.toLowerCase()) === index);" },
  { slug: "customers-without-orders", title: "Customers without orders", right: "select name from customers where id not in (select customer_id from orders where customer_id is not null) order by name" },
]) {
  test(`the task ${slug} accepts a right answer and explains a mistake`, async ({ page }, { project }) => {
    await enterDemo(page, "Learner");
    await page.goto(`/compiler/${slug}`);
    await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();
    await write(page, right);
    await page.getByRole("button", { name: "Submit" }).click();
    await expect(result(page).getByText("Accepted")).toBeVisible();

    await write(page, right.replace("filter", "filtr").replace("customers", "customer"));
    await page.getByRole("button", { name: "Submit" }).click();
    await expect(result(page).getByText("The program crashed")).toBeVisible();
    await expect(result(page).getByRole("region", { name: "Error messages" })).toContainText(/filtr is not a function|no such table/);
    await takeScreenshot(page, `screenshots/task-${slug}-${project.name}.png`);

    if (project.name === "phone") return;
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      expect([width, await page.evaluate(() => document.documentElement.scrollWidth)]).toEqual([width, width]);
    }
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(" | ")}`)).toEqual([]);
  });
}

test("an address of a task that does not exist says so", async ({ page }) => {
  await page.goto("/compiler/no-such-task");
  await expect(page.getByRole("heading", { name: "This task does not exist" })).toBeVisible();
});
