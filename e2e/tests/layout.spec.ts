import { enterDemo } from "../account.ts";
import { fitsEveryScreen } from "../fits.ts";
import { pages } from "../pages.ts";
import { expect, test } from "../test.ts";

/** Pages that are finished. The old one joins when it is rebuilt. */
const finished = pages.filter(({ name }) => name !== "home");

/** Pages for signed-in people, each seen by somebody in the demo who can open it. */
const signedIn = [
  { name: "settings", path: "/settings", heading: "Settings", role: "Admin" },
  { name: "profile", path: "/people/demo-admin", heading: "Demo Admin", role: "Admin" },
  { name: "numbers", path: "/admin", heading: "Numbers", role: "Admin" },
  { name: "people", path: "/admin/users", heading: "People", role: "Admin" },
  { name: "approvals", path: "/admin/approvals", heading: "Approvals", role: "Admin" },
  { name: "approvals-jobs", path: "/admin/approvals?kind=jobs&status=approved", heading: "Approvals", role: "Admin" },
  { name: "content", path: "/admin/content", heading: "Content", role: "Admin" },
  { name: "edit-content", path: "/admin/content/problem/two-sum", heading: "Change a page", role: "Admin" },
  { name: "audit-log", path: "/admin/audit", heading: "Audit log", role: "Admin" },
  { name: "employer", path: "/employer", heading: "Your jobs", role: "Employer" },
  { name: "new-job", path: "/employer/jobs/new", heading: "Post a job", role: "Employer" },
  { name: "applications", path: "/applications", heading: "Your applications", role: "Learner" },
] as const;

for (const { name, path, heading, role } of [...finished.map((page) => ({ ...page, role: null })), ...signedIn]) {
  test(`${name} fits every screen and has no accessibility problem`, async ({ page }, { project }) => {
    test.skip(project.name === "phone", "It sets the sizes itself");
    if (role) await enterDemo(page, role);
    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
    await expect(page.getByText(/^Loading/)).toHaveCount(0);

    await fitsEveryScreen(page);
  });
}

test("the menu on a phone opens, closes with Escape and leads to the pages", async ({ page }, { project }) => {
  test.skip(project.name === "desktop", "Only small screens have it");
  const link = page.getByRole("banner").getByRole("link", { name: "Leaderboard" });
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Open the menu" }).click();
  await expect(link).toBeVisible();
  await page.screenshot({ path: `screenshots/menu-${project.name}.png` });

  await page.keyboard.press("Escape");
  await expect(link).toBeHidden();
  await expect(page.getByRole("button", { name: "Open the menu" })).toBeFocused();

  await page.getByRole("button", { name: "Open the menu" }).click();
  await link.click();
  await expect(page).toHaveURL("/leaderboard");
  await expect(page.getByRole("button", { name: "Open the menu" })).toBeVisible();
});
