import { readFileSync } from "node:fs";
import type { Locator, Page } from "@playwright/test";
import { account, enterDemo, signUp } from "../account.ts";
import { fitsEveryScreen } from "../fits.ts";
import { takeScreenshot } from "../screenshot.ts";
import { expect, test } from "../test.ts";

const heading = (page: Page, name: string) => page.getByRole("heading", { name, exact: true });
const box = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const cards = (page: Page) => page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("heading", { level: 2 }) });

const firstPages = { Learner: "/practice", Employer: "/employer", Admin: "/admin" };

async function be(page: Page, role: keyof typeof firstPages) {
  await page.getByRole("complementary", { name: "Demo" }).getByRole("button", { name: role }).click();
  await expect(page).toHaveURL(firstPages[role]);
  await expect(page.getByRole("button", { name: `Account of Demo ${role}` })).toBeVisible();
}

async function fromMenu(page: Page, role: string, link: string) {
  await page.getByRole("button", { name: `Account of Demo ${role}` }).click();
  await page.getByRole("link", { name: link }).click();
}

/** Clicks something that saves a file, and gives its name and its content. */
async function save(page: Page, button: Locator) {
  const [download] = await Promise.all([page.waitForEvent("download"), button.click()]);
  return { name: download.suggestedFilename(), text: readFileSync(await download.path(), "latin1") };
}

/** The smallest file that has the frame of a PDF. */
const aPdf = (() => {
  const start = "%PDF-1.7\n";
  return Buffer.from(`${start}xref\n0 1\n0000000000 65535 f \ntrailer\n<< /Size 1 >>\nstartxref\n${start.length}\n%%EOF\n`);
})();

test("the whole story: a job is posted, approved, applied for and answered", async ({ page }, { project }) => {
  test.slow();
  await page.goto("/jobs");
  await page.getByRole("button", { name: "Try it as an employer" }).click();
  await expect(page).toHaveURL("/employer");
  const company = box(page, "Pickle Lighthouse Studio");
  await expect(company.getByText("Approved")).toBeVisible();
  await takeScreenshot(page, `screenshots/employer-${project.name}.png`);

  await company.getByRole("link", { name: "Post a job" }).click();
  await page.getByRole("button", { name: "Send for approval" }).click();
  await expect(page.getByLabel("Title")).toBeFocused();
  await expect(page.getByText("Use at least 3 characters")).toBeVisible();
  await expect(page.getByText("Name at least one skill")).toBeVisible();
  await page.getByLabel("Title").fill("Rain Map Developer");
  await page.getByLabel("Place").fill("Sylhet");
  await page.getByLabel("Skills").fill("SQL, Maps");
  await page.getByLabel("Description").fill("You draw maps that show where it rains.\n\nWhat you bring:\n- a love of maps\n- an umbrella");
  await takeScreenshot(page, `screenshots/job-form-${project.name}.png`);
  await page.getByRole("button", { name: "Send for approval" }).click();
  await expect(heading(page, "Rain Map Developer")).toBeVisible();
  await expect(page.getByText("An admin reads it first.")).toBeVisible();
  const ownPage = page.url();

  await be(page, "Admin");
  await expect(page).toHaveURL("/admin");
  await fromMenu(page, "Admin", "Approvals");
  await expect(page.getByText("2 companies")).toBeVisible();
  await takeScreenshot(page, `screenshots/approvals-${project.name}.png`);
  await page.getByRole("button", { name: "Jobs", exact: true }).click();
  await page.getByRole("link", { name: "Rain Map Developer" }).click();
  await expect(box(page, "The job").getByText("a love of maps")).toBeVisible();
  await takeScreenshot(page, `screenshots/job-review-${project.name}.png`);
  await page.getByRole("button", { name: "Approve: Rain Map Developer", exact: true }).click();
  await expect(page.getByText("Online")).toBeVisible();

  await be(page, "Learner");
  await page.goto("/jobs");
  await cards(page).first().getByRole("link", { name: "Rain Map Developer" }).click();
  await page.getByLabel("A few words to the employer").fill("I never leave without an umbrella.");
  await takeScreenshot(page, `screenshots/job-apply-${project.name}.png`);
  await page.getByRole("button", { name: "Send the application" }).click();
  await expect(box(page, "Your application").getByText("Received")).toBeVisible();

  await be(page, "Employer");
  await page.goto(ownPage);
  const application = box(page, "Demo Learner");
  await expect(application.getByText("I never leave without an umbrella.")).toBeVisible();
  const cv = await save(page, application.getByRole("button", { name: "Open the CV: Demo Learner" }));
  expect(cv.name).toBe("sample-cv.pdf");
  expect(cv.text).toMatch(/^%PDF-1.4[^]*Robin Sample/);
  await application.getByRole("button", { name: "Interview" }).click();
  await expect(application.getByRole("button", { name: "Interview" })).toHaveAttribute("aria-pressed", "true");
  await takeScreenshot(page, `screenshots/received-${project.name}.png`);

  await be(page, "Learner");
  await fromMenu(page, "Learner", "Your applications");
  const own = box(page, "Rain Map Developer");
  await expect(own.getByRole("list", { name: "Steps so far" }).getByRole("listitem")).toHaveText([/^Received/, /^Interview/]);
  await takeScreenshot(page, `screenshots/applications-${project.name}.png`);

  await own.getByRole("button", { name: "Take it back: Rain Map Developer" }).click();
  await own.getByRole("button", { name: "Yes, take it back" }).click();
  await expect(own.getByText("Withdrawn").first()).toBeVisible();
  await be(page, "Employer");
  await page.goto(ownPage);
  await expect(application.getByText("has taken this application back")).toBeVisible();
  await expect(application.getByText("umbrella")).toHaveCount(0);
  await expect(application.getByRole("button")).toHaveCount(0);
});

test("jobs can be searched and filtered, the address keeps the search, and the file has the same jobs", async ({ page }) => {
  await page.goto("/jobs");
  await expect(page.getByText("24 open jobs")).toBeVisible();
  await expect(cards(page)).toHaveCount(10);
  await page.getByRole("link", { name: "Next" }).click();
  await expect(page.getByText("Page 2 of 3")).toBeVisible();

  await page.getByRole("searchbox", { name: "Search" }).fill("mango");
  await page.getByLabel("Type").selectOption("Internship");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("1 job fits your search")).toBeVisible();
  await expect(page).toHaveURL("/jobs?search=mango&type=internship");
  await page.reload();
  await expect(cards(page)).toHaveCount(1);
  const { name, text } = await save(page, page.getByRole("link", { name: "Save as CSV" }));
  expect(name).toMatch(/^compilex-jobs-\d{4}-\d\d-\d\d\.csv$/);
  expect(text.trim().split("\n")).toHaveLength(2);
  expect(text).toContain("Game Developer Intern");

  await page.getByRole("searchbox", { name: "Search" }).fill("no such job");
  await page.keyboard.press("Enter");
  await expect(page.getByText("No job fits this search.")).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Show all jobs" }).first().click();
  await expect(page.getByText("24 open jobs")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("searchbox", { name: "Search" })).toHaveValue("no such job");
});

test("without an account, a job leads into the demo with one click, back to the same job", async ({ page }) => {
  await page.goto("/jobs?search=game+developer");
  await page.getByRole("link", { name: "Game Developer Intern" }).click();
  await page.getByRole("button", { name: "Try it in the demo" }).click();
  // The demo learner has applied for this one already.
  await expect(box(page, "Your application")).toBeVisible();
  await page.goto("/jobs/00000000-0000-4000-8000-000000000000");
  await expect(heading(page, "This job is not there")).toBeVisible();
  await page.getByRole("link", { name: "See all jobs" }).click();
  await expect(page).toHaveURL("/jobs");
});

test("an own CV must be a real PDF, and can be used, opened and deleted", async ({ page }, { project }) => {
  await enterDemo(page, "Learner");
  await page.goto("/applications");
  const shelf = box(page, "Your CVs");
  const input = shelf.getByLabel("Upload your own CV");
  await input.setInputFiles({ name: "cv.txt", mimeType: "text/plain", buffer: Buffer.from("me") });
  await expect(shelf.getByText("Please choose a PDF file.")).toBeVisible();
  await input.setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(2 * 1024 * 1024 + 1) });
  await expect(shelf.getByText("This file is larger than 2 MB.")).toBeVisible();
  await input.setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: Buffer.from("<h1>Me</h1>") });
  await expect(shelf.getByText("This is not a PDF file, or it is damaged.")).toBeVisible();
  await takeScreenshot(page, `screenshots/cv-refused-${project.name}.png`);
  await input.setInputFiles({ name: "আমার CV.pdf", mimeType: "application/pdf", buffer: aPdf });
  await expect(shelf.getByText("আমার CV.pdf")).toBeVisible();
  expect(await save(page, shelf.getByRole("button", { name: "Open: আমার CV.pdf" }))).toEqual({ name: "আমার CV.pdf", text: aPdf.toString("latin1") });

  await page.goto("/jobs");
  await cards(page).first().getByRole("link").click();
  await expect(page.getByRole("radio", { name: /আমার CV.pdf/ })).toBeChecked();
  await page.getByRole("button", { name: "Send the application" }).click();
  await expect(box(page, "Your application")).toBeVisible();
  await page.getByRole("link", { name: "See your applications" }).click();
  await shelf.getByRole("button", { name: "Delete: আমার CV.pdf" }).click();
  await expect(shelf.getByText("1 application uses this CV.")).toBeVisible();
  await shelf.getByRole("button", { name: "Delete it" }).click();
  await expect(shelf.getByText("আমার CV.pdf")).toHaveCount(0);
  await expect(page.getByText("You have deleted the CV of this application.")).toBeVisible();
});

test("a job and a company are sent back with a reason, corrected and sent again", async ({ page }, { project }) => {
  await enterDemo(page, "Admin");
  await page.goto("/admin/approvals");
  const waiting = page.getByRole("region", { name: "Moss Piano Audio" });
  await waiting.getByRole("button", { name: "Do not approve: Moss Piano Audio" }).click();
  await waiting.getByRole("button", { name: "Send it back" }).click();
  await expect(waiting.getByText("Say in a few words what has to change")).toBeVisible();
  await waiting.getByLabel("What has to change?").fill("Please say where the company is.");
  await waiting.getByRole("button", { name: "Send it back" }).click();
  await expect(page.getByText("1 company", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Jobs", exact: true }).click();
  await page.getByRole("button", { name: "Approved", exact: true }).click();
  // Its company is approved, so this one can lose its approval later too.
  await page.getByRole("link", { name: "Design Intern" }).first().click();
  await page.getByRole("button", { name: /^Take back the approval/ }).click();
  await page.getByLabel("What has to change?").fill("Please name the salary.");
  await page.getByRole("button", { name: "Send it back" }).click();
  await expect(page.getByText("Not approved")).toBeVisible();

  await be(page, "Employer");
  await page.goto("/employer");
  await expect(page.getByText("The admin wrote: Please name the salary.")).toBeVisible();
  await page.getByRole("link", { name: "Design Intern" }).click();
  await expect(box(page, "Applications").getByText("You cannot see the applications at the moment.")).toBeVisible();
  await expect(box(page, "Applications").getByRole("listitem")).toHaveCount(0);
  await takeScreenshot(page, `screenshots/applications-hidden-${project.name}.png`);
  await page.getByRole("link", { name: "Change the job" }).click();
  await expect(page.getByLabel("Salary")).toBeVisible();
  await takeScreenshot(page, `screenshots/job-edit-${project.name}.png`);
  await page.getByLabel("Salary").fill("BDT 70,000 a month");
  await page.getByRole("button", { name: "Send for approval" }).click();
  await expect(page.getByText("Waits for approval")).toBeVisible();
  await expect(page.getByText("Please name the salary.")).toHaveCount(0);

  await page.getByRole("button", { name: "Close the job" }).click();
  await page.getByRole("button", { name: "Yes, close it" }).click();
  await expect(page.getByText("Closed", { exact: true })).toBeVisible();
  await expect(page.getByText("You cannot see the applications at the moment.")).toBeVisible();
  await page.goto("/employer");
  await expect(page.getByText("Applications hidden until the next approval")).toBeVisible();
  await page.getByRole("button", { name: "Add your company" }).click();
  await page.getByLabel("Name of the company").fill("Rain Department");
  await page.getByLabel("Website").fill("http://rain.example.com");
  await page.getByLabel("What the company does").fill("We tell people in time that it will rain.");
  await page.getByRole("button", { name: "Send for approval" }).click();
  await expect(page.getByText("Use a full address that starts with https://")).toBeVisible();
  await page.getByLabel("Website").fill("https://rain.example.com");
  await page.getByRole("button", { name: "Send for approval" }).click();
  await expect(box(page, "Rain Department").getByText("Waits for approval")).toBeVisible();
  await takeScreenshot(page, `screenshots/employer-own-company-${project.name}.png`);
});

test("a new employer finds a private company to practice with, and nothing in it waits", async ({ page }, { project }) => {
  await signUp(page, `karen-${project.name}-${Date.now()}@example.com`, "/sign-up?next=%2Femployer", "Employer");
  await expect(account(page)).toBeVisible();
  await expect(page).toHaveURL("/employer");
  const practice = box(page, "Pickle Lighthouse Studio");
  await expect(practice.getByText("only you can see it")).toBeVisible();
  await takeScreenshot(page, `screenshots/employer-new-account-${project.name}.png`);
  await practice.getByRole("link", { name: "Post a job" }).click();
  await page.getByLabel("Title").fill("Umbrella Tester");
  await page.getByLabel("Place").fill("Sylhet");
  await page.getByLabel("Skills").fill("Patience");
  await page.getByLabel("Description").fill("You stand in the rain and write down what happens to the umbrella.");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Online")).toBeVisible();
  await page.getByRole("link", { name: "See it on the board" }).click();
  await expect(page.getByText("Only you can see this job")).toBeVisible();
  await expect(page.getByText("This is your own job.")).toBeVisible();
});

test("everything works with the keyboard alone", async ({ page }, { project }) => {
  test.skip(project.name === "phone", "A phone has no Tab key");
  await enterDemo(page, "Learner");
  await page.goto("/jobs");
  await expect(cards(page)).toHaveCount(10);
  const reach = async (target: Locator) => {
    for (let presses = 0; presses < 60; presses++) {
      if (await target.evaluate((element) => element === document.activeElement)) return;
      await page.keyboard.press("Tab");
    }
    throw new Error("Nobody can reach this with the Tab key");
  };
  await reach(page.getByRole("searchbox", { name: "Search" }));
  await page.keyboard.type("community");
  await page.keyboard.press("Enter");
  await expect(page.getByText(/fits? your search/)).toBeVisible();
  await page.goto("/jobs");
  await expect(cards(page)).toHaveCount(10);
  const first = cards(page).first().getByRole("link");
  await reach(first);
  await takeScreenshot(page, "screenshots/jobs-focus-desktop.png");
  await page.keyboard.press("Enter");

  await reach(page.getByRole("radio", { name: /sample-cv.pdf/ }));
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Upload your own CV")).toBeFocused();
  await reach(page.getByLabel("A few words to the employer"));
  await page.keyboard.type("Sent without a mouse.");
  await reach(page.getByRole("button", { name: "Send the application" }));
  await page.keyboard.press("Enter");
  await expect(box(page, "Your application")).toBeVisible();
  // The form is gone, and the keyboard goes on from what has come in its place.
  await expect(page.getByRole("link", { name: "See your applications" })).toBeFocused();
  await page.keyboard.press("Enter");

  const takeBack = page.getByRole("button", { name: /^Take it back/ }).first();
  await expect(takeBack).toBeVisible();
  await reach(takeBack);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Yes, take it back" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Yes, take it back" })).toHaveCount(0);
  // The keyboard goes on from the same place.
  await expect(takeBack).toBeFocused();

  await be(page, "Employer");
  await page.goto("/employer");
  const job = page.getByRole("link", { name: "Design Intern" });
  await expect(job).toBeVisible();
  await reach(job);
  await page.keyboard.press("Enter");
  const answer = page.getByRole("group", { name: /^Answer to/ }).first().getByRole("button", { name: "Offer" });
  await expect(answer).toBeVisible();
  await reach(answer);
  await page.keyboard.press("Space");
  await expect(answer).toHaveAttribute("aria-pressed", "true");
  await expect(answer).toBeFocused();
});

test("the pages of one job fit every screen", async ({ page }, { project }) => {
  test.skip(project.name === "phone", "It sets the sizes itself");
  await enterDemo(page, "Employer");
  await page.goto("/employer");
  const job = page.getByRole("link", { name: "Design Intern" });
  await expect(job).toBeVisible();
  const path = (await job.getAttribute("href"))!;
  await page.goto(path);
  await expect(heading(page, "Applications")).toBeVisible();
  await fitsEveryScreen(page);
  await page.goto(`${path}/edit`);
  await expect(page.getByLabel("Title")).toHaveValue("Design Intern");
  await fitsEveryScreen(page);
  await be(page, "Admin");
  await page.goto(path.replace("/employer", "/admin"));
  await expect(heading(page, "Applications")).toBeVisible();
  await fitsEveryScreen(page);
  await be(page, "Learner");
  await page.goto(path.replace("/employer", ""));
  await expect(page.getByRole("button", { name: "Send the application" })).toBeVisible();
  await fitsEveryScreen(page);
});
