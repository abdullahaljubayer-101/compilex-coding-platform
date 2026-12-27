/**
 * Compares the look of two running versions of the site and prints how much each page changed.
 * Usage: node compare.ts <address before> <address after>
 * It only informs and never fails, because a change can be wanted.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import { pages } from "./pages.ts";
import { takeScreenshot } from "./screenshot.ts";

const [before, after] = process.argv.slice(2);
if (!before || !after) throw new Error("Usage: node compare.ts <address before> <address after>");

const widths = [390, 1280];
const folder = "comparison";
mkdirSync(folder, { recursive: true });

const browser = await chromium.launch();
for (const { name, path } of pages) {
  for (const width of widths) {
    const [old, current] = await Promise.all([
      photograph(before + path, width, `${name}-${width}-before.png`),
      photograph(after + path, width, `${name}-${width}-after.png`),
    ]);
    console.log(`${name} ${width}px: ${describeChange(old, current, `${name}-${width}-change.png`)}`);
  }
}
await browser.close();

async function photograph(url: string, width: number, file: string): Promise<PNG> {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  // Some old pages show random numbers. A fixed value makes the pictures comparable.
  await page.addInitScript(() => {
    Math.random = () => 0.5;
  });
  await page.goto(url, { waitUntil: "networkidle" });
  const picture = PNG.sync.read(await takeScreenshot(page, `${folder}/${file}`));
  await page.close();
  return picture;
}

function describeChange(old: PNG, current: PNG, file: string): string {
  const size = `${old.width}x${old.height} -> ${current.width}x${current.height}`;
  const width = Math.min(old.width, current.width);
  const height = Math.min(old.height, current.height);
  const a = crop(old, width, height);
  const b = crop(current, width, height);
  const change = new PNG({ width, height });
  const pixels = pixelmatch(a.data, b.data, change.data, width, height, { threshold: 0.1, diffMask: true });
  if (pixels === 0 && old.height === current.height && old.width === current.width) return `same (${size})`;

  writeFileSync(`${folder}/${file}`, PNG.sync.write(change));
  return `${((100 * pixels) / (width * height)).toFixed(2)}% changed, size ${size}, rows ${changedRows(change)}`;
}

function crop(picture: PNG, width: number, height: number): PNG {
  const result = new PNG({ width, height });
  PNG.bitblt(picture, result, 0, 0, width, height, 0, 0);
  return result;
}

/** Lists the parts of the page that changed, as "from-to" in pixels from the top. */
function changedRows(change: PNG): string {
  const groups: [number, number][] = [];
  for (let y = 0; y < change.height; y++) {
    const row = change.data.subarray(y * change.width * 4, (y + 1) * change.width * 4);
    if (!row.some((value, index) => index % 4 === 3 && value > 0)) continue;
    const last = groups.at(-1);
    if (last && y - last[1] <= 20) last[1] = y;
    else groups.push([y, y]);
  }
  return groups.map(([from, to]) => `${from}-${to}`).join(", ") || "none";
}
