import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { enterDemo } from "../account.ts";
import { takeScreenshot } from "../screenshot.ts";
import { expect, test } from "../test.ts";

const editor = (page: Page) => page.getByRole("textbox", { name: /^Code in/ });
const result = (page: Page) => page.getByRole("region", { name: "Result", exact: true });
const run = (page: Page) => page.getByRole("button", { name: "Run", exact: true });

async function open(page: Page, language = "Python") {
  await enterDemo(page, "Learner");
  await page.goto("/compiler");
  await page.getByLabel("Language").selectOption(language);
  await expect(editor(page)).toHaveAccessibleName(`Code in ${language}`);
}

/** Types like a person: selects everything and writes over it. */
async function write(page: Page, code: string) {
  await editor(page).click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText(code);
}

test("a visitor writes code, enters the demo, finds the code again and runs it", async ({ page }, { project }) => {
  await page.goto("/compiler");
  await page.getByLabel("Language").selectOption("C++");
  await write(page, '#include <iostream>\nint main() { int n; std::cin >> n; std::cout << "twice: " << n * 2; }');
  await page.getByRole("textbox", { name: "Input" }).fill("21");
  await expect(run(page)).toHaveCount(0);
  await expect(page.getByText("needs no account")).toBeVisible();
  await takeScreenshot(page, `screenshots/compiler-signed-out-${project.name}.png`);

  await page.getByRole("main").getByRole("link", { name: "Try the demo" }).click();
  await page.getByRole("button", { name: /^Learner/ }).click();
  await expect(page).toHaveURL("/compiler");
  await expect(editor(page)).toContainText("twice: ");
  await expect(page.getByRole("textbox", { name: "Input" })).toHaveValue("21");

  await run(page).click();
  // Often the very first program on a fresh computer, which still has to read the whole compiler from its disk.
  await expect(result(page).getByRole("group", { name: "Output" })).toHaveText("twice: 42", { timeout: 20_000 });
  await expect(result(page).getByText("Finished")).toBeInViewport();
  await expect(page.getByText("19 runs left today")).toBeVisible();
  await takeScreenshot(page, `screenshots/compiler-finished-${project.name}.png`);
});

test("the editor has its colors and can be used with the keyboard alone", async ({ page }, { project }) => {
  test.skip(project.name === "phone", "A phone has no keyboard like this");
  await open(page, "JavaScript");
  // Colors come from style sheets that the strict security headers must let through.
  const colors = await editor(page).evaluate((element) =>
    [...new Set([...element.querySelectorAll("span")].map((span) => getComputedStyle(span).color))].length,
  );
  expect(colors).toBeGreaterThan(2);
  expect(await editor(page).evaluate((element) => getComputedStyle(element).fontFamily)).toContain("JetBrains Mono");

  await page.getByLabel("Language").focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Start again" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(editor(page)).toBeFocused();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("for (const i of [1, 2]) {\nconsole.log(i);");
  // The second line was indented and the brackets were closed by themselves. Tab adds one more step.
  await page.keyboard.press("Home");
  await page.keyboard.press("Tab");
  await expect(editor(page)).toContainText("    console.log(i);");
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(result(page).getByRole("group", { name: "Output" })).toHaveText("1\n2\n");
  await expect(editor(page)).toBeFocused();

  // A bracket goes around the selected text, like in other editors.
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("(");
  await expect(editor(page)).toContainText("(for (const i of [1, 2]) {");
  await page.keyboard.press("ControlOrMeta+z");

  await page.keyboard.press("Escape");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("textbox", { name: "Input" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(run(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(result(page).getByText("Running your code")).toBeVisible();
  await expect(run(page)).toBeFocused();
  await expect(result(page).getByText("Finished")).toBeVisible();
});

test("the compiler page leads on to the problems, also with the old addresses of its small tasks", async ({ page }, { project }) => {
  await page.goto("/compiler");
  const next = page.getByRole("region", { name: "Ready for a real problem?" });
  await expect(next.getByRole("listitem")).toHaveCount(3);
  await takeScreenshot(page, `screenshots/compiler-next-${project.name}.png`);
  await next.getByRole("listitem").first().getByRole("link").click();
  await expect(page).toHaveURL(/\/practice\/problem\/./);
  await expect(editor(page)).toBeVisible();
  await page.goBack();
  await next.getByRole("link", { name: /^See all \d+ problems$/ }).click();
  await expect(page).toHaveURL("/practice");

  await page.goto("/compiler/customers-without-orders");
  await expect(page).toHaveURL("/practice/problem/customers-without-orders");
  await expect(page.getByRole("heading", { name: "Customers without Orders", level: 1 })).toBeVisible();
  for (const old of ["sum-of-a-list", "remove-repeats"]) {
    await page.goto(`/compiler/${old}`);
    await expect(page).toHaveURL("/practice?difficulty=easy");
    await expect(page.getByLabel("Difficulty")).toHaveValue("easy");
  }
});

test("every language keeps its own code, and Start again can be undone", async ({ page }) => {
  await open(page);
  await write(page, "print('mine')");
  await page.getByLabel("Language").selectOption("Java");
  await expect(editor(page)).toContainText("class Main");
  await page.getByLabel("Language").selectOption("Python");
  await expect(editor(page)).toHaveText("print('mine')");
  await page.reload();
  await expect(editor(page)).toHaveText("print('mine')");

  await page.getByRole("button", { name: "Start again" }).click();
  await expect(editor(page)).toContainText("name = input()");
  await editor(page).click();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(editor(page)).toHaveText("print('mine')");
});

for (const { name, language, code, title, says } of [
  { name: "compile-error", language: "Java", code: 'class Main {\n  void run() { int x = "a"; }\n}', title: "Compile error", says: "incompatible types" },
  { name: "crash", language: "C", code: "int main(void) {\n  int *nowhere = 0;\n  return *nowhere;\n}", title: "The program crashed", says: "memory that does not belong to it" },
  { name: "time-limit", language: "Python", code: "print('I will never stop')\nwhile True:\n    pass", title: "Time limit reached", says: "4 seconds" },
  { name: "memory-limit", language: "Python", code: "numbers = []\nwhile True:\n    numbers += [1] * 1_000_000", title: "Memory limit reached", says: "256 MB" },
  { name: "output-limit", language: "Python", code: "while True:\n    print('again and again')", title: "Too much output", says: "64 KB" },
]) {
  test(`it explains a ${name}`, async ({ page }, { project }) => {
    await open(page, language);
    await write(page, code);
    await run(page).click();
    await expect(result(page).getByText(title)).toBeVisible({ timeout: 20_000 });
    await expect(result(page)).toContainText(says);
    await takeScreenshot(page, `screenshots/compiler-${name}-${project.name}.png`);
  });
}

const failed = (code: string, message: string) => `${JSON.stringify({ event: "failed", error: { code, message, requestId: "1" } })}\n`;

for (const { name, title, answer } of [
  {
    name: "waiting",
    title: "Waiting for a free machine",
    // The answer never ends, so the page stays in this state.
    answer: null,
  },
  { name: "busy", title: "All machines are busy", answer: failed("judge_busy", "Many people run code right now. Please try again in a moment.") },
  { name: "not-available", title: "Running code is not available", answer: failed("judge_unavailable", "We cannot run code right now. Your code is not lost. Please try again later.") },
  { name: "used-up", title: "The free computing time is used up", answer: failed("judge_used_up", "The free computing time of this site is used up. Please try again in 9 days.") },
]) {
  test(`it says when the judge is ${name}`, async ({ page }, { project }) => {
    await open(page);
    if (answer === null) {
      // A stand-in for `fetch` in the page, because a pretended network answer always arrives as a whole.
      await page.evaluate(() => {
        const original = window.fetch.bind(window);
        window.fetch = (input, init) =>
          input === "/api/compiler/run"
            ? Promise.resolve(new Response(new ReadableStream({ start: (stream) => stream.enqueue(new TextEncoder().encode('{"event":"waiting"}\n')) })))
            : original(input, init);
      });
    } else {
      await page.route("**/api/compiler/run", (route) =>
        route.fulfill({ contentType: "application/x-ndjson", body: `{"event":"running"}\n${answer}` }),
      );
    }
    await run(page).click();
    await expect(result(page).getByText(title)).toBeVisible();
    await expect(result(page).getByRole("group")).toHaveCount(0);
    await takeScreenshot(page, `screenshots/compiler-${name}-${project.name}.png`);
  });
}

test("the free runs of a demo visit end with a clear message", async ({ page }, { project }) => {
  test.skip(project.name === "phone", "Once is enough");
  await open(page);
  // The API itself says no here. 20 runs is all that one visit gets.
  await page.evaluate(async () => {
    for (let count = 0; count < 20; count++) {
      const response = await fetch("/api/compiler/run", {
        method: "POST",
        headers: { "X-CompileX": "1", "Content-Type": "application/json" },
        body: JSON.stringify({ language: "c", code: "int main(void) { return 0; }" }),
      });
      await response.text();
    }
  });
  await page.reload();
  await expect(page.getByText("0 runs left today")).toBeVisible();
  await run(page).click();
  await expect(result(page).getByText("A limit is reached")).toBeVisible();
  await expect(result(page)).toContainText("This demo visit has used up its free computing time. Please try again in");
  await takeScreenshot(page, `screenshots/compiler-limit-${project.name}.png`);
});

test("no code at all is refused at once, and a simple text field helps when the editor cannot load", async ({ page }) => {
  await page.route(/CodeMirrorEditor/, (route) => route.abort());
  await open(page);
  await editor(page).fill("");
  await run(page).click();
  await expect(result(page)).toContainText("Write some code first");
  await editor(page).fill("print(input() * 2)");
  await run(page).click();
  await expect(result(page).getByRole("group", { name: "Output" })).toHaveText("CompileXCompileX\n");
});

test("the page fits every screen and has no accessibility problem, also with a result", async ({ page }, { project }) => {
  test.skip(project.name === "phone", "It sets the sizes itself");
  await open(page);
  await write(page, "print('a very long line ' * 40)\nraise ValueError('no ' * 100)");
  await run(page).click();
  await expect(result(page).getByText("The program crashed")).toBeVisible();
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect([width, contentWidth]).toEqual([width, width]);
  }
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(" | ")}`)).toEqual([]);
});
