import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import type { Picture } from "../../backend/content/courses/course.ts";
import { courses } from "../../backend/content/courses/index.ts";
import { expect, test } from "../test.ts";

const lessons = courses.flatMap((course) =>
  course.lessons.map(({ slug, sections }) => ({
    path: `/learn/course/${course.slug}/${slug}`,
    pictures: sections.flatMap(({ content }) => content.flatMap((part) => (typeof part === "object" && "pictures" in part ? part.pictures : []))),
  })),
);

/** Shows a small page alone, so the accessibility checker sees it like any other page. */
async function show(page: Page, { html, css }: Picture) {
  await page.setContent(`<!doctype html><html lang="en"><title>Picture</title><main class="page">${html}</main></html>`);
  await page.addStyleTag({ content: css });
}

/** The rules of WCAG 2.2, levels A and AA. */
async function brokenRules(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  return violations.map(({ id }) => id);
}

for (const { path, pictures } of lessons.filter(({ pictures }) => pictures.length > 0)) {
  test(`the good examples of ${path} are good, and the bad ones have the problem that the text names`, async ({ page }, { project }) => {
    test.skip(project.name === "phone", "The small pages are the same on every screen");
    for (const picture of pictures) {
      await show(page, picture);
      const rules = await brokenRules(page);
      expect([picture.caption, rules]).toEqual([picture.caption, picture.breaks ? [picture.breaks] : []]);
    }
  });

  test(`the HTML and CSS of ${path} are what a browser understands`, async ({ page }, { project }) => {
    test.skip(project.name === "phone", "The small pages are the same on every screen");
    for (const { html, css, caption } of pictures) {
      const problems = await page.evaluate(
        ({ html, css }) => {
          const template = document.createElement("template");
          template.innerHTML = html;
          const tags = (text: string) => (text.match(/<\/?[a-z\d]+/g) ?? []).join(" ");
          const declarations = [...css.matchAll(/[;{]\s*([\w-]+):\s*([^;{}]+);/g)];
          return [
            ...(tags(template.innerHTML) === tags(html) ? [] : ["The browser repairs the HTML"]),
            ...declarations.filter(([, name, value]) => !CSS.supports(name!, value!)).map(([text]) => text),
          ];
        },
        { html, css },
      );
      expect([caption, problems]).toEqual([caption, []]);
    }
  });
}

test("pictures are described for screen readers and take no clicks, and the ones to try work with the keyboard", async ({ page }) => {
  await page.goto("/learn/course/ui-ux-design-principles/pages-for-everybody");
  await expect(page.getByText("Picture: Three buttons that all look alike: Reply, Forward and Delete.")).toBeAttached();
  // The picture itself is not there for the keyboard and for screen readers.
  await expect(page.getByRole("button", { name: "Forward" })).toHaveCount(0);

  const question = page.locator("summary", { hasText: "When do you open?" });
  await question.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Every day at nine.")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.locator("summary", { hasText: "Can I bring my dog?" })).toBeFocused();

  await page.goto("/learn/course/ui-ux-design-principles/forms-without-guessing");
  const email = page.getByLabel("Email", { exact: true });
  await page.getByText("Email", { exact: true }).last().click();
  await expect(email).toBeFocused();
});
