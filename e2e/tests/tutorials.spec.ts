import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { tutorials } from "../../backend/content/tutorials/index.ts";
import { Follower } from "../../backend/tests/helpers/follow.ts";
import { fitsEveryScreen } from "../fits.ts";
import { expect, test } from "../test.ts";

/**
 * Whoever follows a tutorial ends with a page that works. These tests open the files of the texts like a reader does,
 * from an address that only exists here.
 */
const site = "http://tutorial.test";
const types: Record<string, string> = { html: "text/html", css: "text/css", js: "text/javascript" };

test.skip(({ isMobile }) => isMobile, "They set the sizes themselves");

const filesOf = (slug: string) =>
  tutorials.find((tutorial) => tutorial.slug === slug)!.sections.flatMap(({ content }) => content.filter((step) => typeof step === "object" && "file" in step));

/** Opens the page with the files that somebody has after the given number of steps with this file. */
async function openAfter(page: Page, slug: string, file: string, step: number) {
  const all = filesOf(slug);
  const until = all.indexOf(all.filter((entry) => entry.file === file)[step - 1]!);
  expect(until).toBeGreaterThanOrEqual(0);
  await serve(page, new Map(all.slice(0, until + 1).map((entry) => [`/${entry.file}`, entry.code])));
  await page.goto(site);
}

async function serve(page: Page, files: Map<string, string>) {
  await page.unrouteAll();
  await page.route(`${site}/**`, (route) => {
    const path = new URL(route.request().url()).pathname.replace(/\/$/, "/index.html");
    const body = files.get(path);
    return body === undefined ? route.fulfill({ status: 404 }) : route.fulfill({ contentType: types[path.split(".").at(-1)!], body });
  });
}

test.describe("CSS Grid Layout Mastery", () => {
  const open = (page: Page, step: number) => openAfter(page, "css-grid-layout", "layout.css", step);
  const boxOf = (page: Page, selector: string) =>
    page.locator(selector).evaluateAll((elements) =>
      elements.map((element) => {
        const { x, y, width, right } = element.getBoundingClientRect();
        return { x: Math.round(x), y: Math.round(y), width: Math.round(width), right: Math.round(right) };
      }),
    );
  /** How many cards stand in the first row. */
  const inFirstRow = async (page: Page) => {
    const cards = await boxOf(page, ".card");
    return cards.filter(({ y }) => y === cards[0]!.y).length;
  };

  test("starts with three equal columns, which are too narrow for a phone", async ({ page }) => {
    await open(page, 1);
    const cards = await boxOf(page, ".card");
    expect(await inFirstRow(page)).toBe(3);
    expect(new Set(cards.map(({ width }) => width)).size).toBe(1);
    await page.setViewportSize({ width: 320, height: 800 });
    expect(await inFirstRow(page)).toBe(3);
  });

  test("then has as many columns as fit, and fits every screen after every step", async ({ page }) => {
    await open(page, 2);
    for (const [width, columns] of [[1280, 4], [700, 3], [500, 2], [320, 1]] as const) {
      await page.setViewportSize({ width, height: 800 });
      expect([width, await inFirstRow(page)]).toEqual([width, columns]);
    }
    for (const step of [2, 3, 4, 5]) {
      await open(page, step);
      await fitsEveryScreen(page);
      await page.setViewportSize({ width: 160, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(160);
    }
  });

  test("gives the last concert a whole row, and the way with `span 2` would be too wide for a phone", async ({ page }) => {
    await open(page, 3);
    for (const width of [1280, 700, 320]) {
      await page.setViewportSize({ width, height: 800 });
      const [[program], [finale]] = [await boxOf(page, ".program"), await boxOf(page, ".finale")];
      expect(finale).toMatchObject({ x: program!.x, right: program!.right });
    }
    expect((await boxOf(page, ".card"))[1]!.width).toBeGreaterThan(250);
    await page.addStyleTag({ content: ".finale { grid-column: span 2; }" });
    const columns = await page.locator(".program").evaluate((program) => getComputedStyle(program).gridTemplateColumns.split(" ").length);
    expect(columns).toBe(2);
  });

  test("puts the information next to the program on a wide screen, and below it on a phone", async ({ page }) => {
    await open(page, 4);
    for (const [width, isNext] of [[1280, true], [768, true], [767, false], [390, false]] as const) {
      await page.setViewportSize({ width, height: 800 });
      const [[program], [info]] = [await boxOf(page, ".program"), await boxOf(page, ".info")];
      expect([width, info!.x > program!.right, info!.y > program!.y]).toEqual([width, isNext, !isNext]);
    }
  });

  test("puts the times of a row on one line, which they were not before", async ({ page }) => {
    const heights = async () => new Set((await boxOf(page, ".card:not(.finale) .time")).map(({ y }) => y)).size;
    await open(page, 4);
    expect(await inFirstRow(page)).toBe(1);
    expect(await heights()).toBeGreaterThan(1);
    await open(page, 5);
    expect(await heights()).toBe(1);
  });
});

test("the app of the tutorial about GitHub Actions works in a folder, as GitHub Pages shows it", async ({ page }) => {
  const tutorial = tutorials.find(({ slug }) => slug === "deploying-react-with-github-actions")!;
  const follower = await Follower.start();
  try {
    // Until the build. The rest is about Git and GitHub.
    const steps = tutorial.sections.slice(0, 3).map(({ title, content }) => ({
      title,
      content: content.map((step) => (typeof step === "object" && "keepsRunning" in step ? "" : step)),
    }));
    await follower.follow({ ...tutorial, sections: steps });
    const files = new Map<string, string>();
    for (const path of await readdir(join(follower.folder, "dist"), { recursive: true })) {
      if (path.includes(".")) files.set(`/split-the-bill/${path}`, await readFile(join(follower.folder, "dist", path), "utf8"));
    }
    await serve(page, files);
  } finally {
    await follower.stop();
  }

  await page.goto(`${site}/split-the-bill/`);
  const parts = page.getByRole("listitem");
  await expect(parts).toHaveText(["33.34", "33.33", "33.33"]);
  await page.getByLabel("People").fill("4");
  await expect(parts).toHaveText(["25.00", "25.00", "25.00", "25.00"]);
  await page.getByLabel("Bill").fill("");
  await expect(page.getByText("Please enter a bill")).toBeVisible();
  await fitsEveryScreen(page);
});
