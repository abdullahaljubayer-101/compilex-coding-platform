import type { Locator, Page } from "@playwright/test";
import { enterDemo, signUp } from "../account.ts";
import { newAddress } from "../mailbox.ts";
import { takeScreenshot } from "../screenshot.ts";
import { expect, test } from "../test.ts";

const wrong = (form: Locator) => form.locator("[aria-invalid=true]");

/** The names and what a screen reader says about them, for all inputs with a message. */
const messages = (form: Locator) =>
  wrong(form).evaluateAll((inputs) =>
    Object.fromEntries(
      inputs.map((input) => {
        const id = input.getAttribute("aria-describedby")!.split(" ").at(-1)!;
        return [input.getAttribute("name")!, document.getElementById(id)?.textContent ?? "nothing"];
      }),
    ),
  );

/** Sends the form, then changes one input after the other with the keyboard. Only the message of that input goes away. */
async function checkMessages(page: Page, form: Locator, send: string, expected: number) {
  await form.getByRole("button", { name: send, exact: true }).click();
  await expect(wrong(form)).toHaveCount(expected);
  let left = await messages(form);
  expect(Object.values(left)).not.toContain("nothing");
  for (const name of Object.keys(left)) {
    const input = form.locator(`[name="${name}"]`);
    const { [name]: message, ...others } = left;
    await expect(input).toHaveAccessibleDescription(new RegExp(message!.slice(0, 20)));
    await input.focus();
    await page.keyboard.press("End");
    await page.keyboard.type("x");
    await expect(input).not.toHaveAttribute("aria-invalid");
    await expect(input).not.toHaveAccessibleDescription(new RegExp(message!.slice(0, 20)));
    await expect(input).toBeFocused();
    expect(await messages(form)).toEqual(others);
    left = others;
  }
}

const formWith = (page: Page, button: string) => page.locator("form").filter({ has: page.getByRole("button", { name: button, exact: true }) });

test("the message of an input goes away when it changes, and the others stay", async ({ page }, { project }) => {
  test.slow();
  await page.goto("/sign-in");
  await checkMessages(page, formWith(page, "Sign in"), "Sign in", 2);
  await page.goto("/sign-up");
  await checkMessages(page, formWith(page, "Send me the code"), "Send me the code", 2);
  await page.goto("/forgot");
  await checkMessages(page, formWith(page, "Send the code"), "Send the code", 1);

  await enterDemo(page, "Employer");
  await page.goto("/employer/jobs/new");
  const job = formWith(page, "Send for approval");
  await checkMessages(page, job, "Send for approval", 4);
  // A message that comes from the API, at an input that is no text.
  await job.getByLabel("Title").fill("Rain Map Developer");
  await job.getByLabel("Place").fill("Sylhet");
  await job.getByLabel("Skills").fill("SQL, sql");
  await job.getByLabel("Description").fill("You draw maps that show where it rains, with two other people.");
  await job.getByLabel("Last day to apply").fill("2026-01-01");
  await job.getByRole("button", { name: "Send for approval" }).click();
  expect(await messages(job)).toEqual({ skills: "One skill is there twice" });
  await job.getByLabel("Skills").fill("SQL");
  await job.getByRole("button", { name: "Send for approval" }).click();
  await expect(job.getByLabel("Last day to apply")).toHaveAccessibleDescription(/This day is over/);
  await takeScreenshot(page, `screenshots/job-form-day-${project.name}.png`);
  await job.getByLabel("Last day to apply").fill("");
  await expect(wrong(job)).toHaveCount(0);
  await page.goto("/employer");
  await page.getByRole("button", { name: "Add your company" }).click();
  await checkMessages(page, formWith(page, "Send for approval"), "Send for approval", 2);

  await enterDemo(page, "Admin");
  await page.goto("/admin/approvals");
  const company = page.getByRole("region", { name: "Moss Piano Audio" });
  await company.getByRole("button", { name: /^Do not approve/ }).click();
  await checkMessages(page, company.locator("form"), "Send it back", 1);
  // A message is not there any more when somebody starts again.
  await company.getByLabel("What has to change?").fill("");
  await company.getByRole("button", { name: "Send it back" }).click();
  await expect(wrong(company)).toHaveCount(1);
  await company.getByRole("button", { name: "Cancel" }).click();
  await company.getByRole("button", { name: /^Do not approve/ }).click();
  await expect(company.getByLabel("What has to change?")).toBeFocused();
  await expect(wrong(company)).toHaveCount(0);
});

test("the same is true in the settings", async ({ page }) => {
  await signUp(page, newAddress("nadia"), "/sign-up?next=/settings");
  const profile = formWith(page, "Save the profile");
  for (const label of ["Name", "Username"]) await profile.getByLabel(label, { exact: true }).fill("-");
  for (const label of ["Website", "GitHub"]) await profile.getByLabel(label).fill("somewhere");
  await checkMessages(page, profile, "Save the profile", 4);
  for (const label of ["Website", "GitHub"]) await profile.getByLabel(label).fill("");
  await profile.getByLabel("Name", { exact: true }).fill("Nadia Khan");
  await profile.getByLabel("Username").fill(`nadia-${crypto.randomUUID().slice(0, 8)}`);
  await profile.getByRole("button", { name: "Save the profile" }).click();
  await expect(profile.getByText("Your profile is saved.")).toBeVisible();
  // What has changed since then is not saved.
  await profile.getByLabel("About you").pressSequentially("I");
  await expect(profile.getByText("Your profile is saved.")).toHaveCount(0);
});
