import { describe, expect, it } from "vitest";
import { cronSecret, startSite } from "../helpers/start-site.ts";

const run = (browser: ReturnType<Awaited<ReturnType<typeof startSite>>["openBrowser"]>, secret = cronSecret) =>
  browser.get("/cron/nightly", { Authorization: `Bearer ${secret}` });

describe("the nightly job", () => {
  it("does not exist for anyone without the secret", async () => {
    const site = await startSite();
    const admin = site.openBrowser();
    await site.enterAs(admin, await site.addUser({ role: "admin" }));
    for (const secret of ["", "wrong", "undefined", `${cronSecret}x`]) {
      expect((await run(admin, secret)).status).toBe(404);
    }
    expect((await admin.get("/cron/nightly")).status).toBe(404);
  });

  it("removes old visits and never changes a real account", async () => {
    const site = await startSite();
    const [real, demo] = [site.openBrowser(), site.openBrowser()];
    await site.enterAs(real, await site.addUser({ username: "nadia" }));
    await demo.post("/demo/enter", { role: "learner" });
    const everyReal = () =>
      site.database.repositories.users.list({ reads: ["live"], writes: null }, { limit: 50, offset: 0 });
    const before = await everyReal();

    site.passTime(3 * 60);
    expect((await run(site.openBrowser())).body).toEqual({ status: "done" });
    expect((await demo.get("/me")).body.state).toBe("signed_out");
    expect((await real.get("/me")).body.state).toBe("signed_in");
    expect(await everyReal()).toEqual(before);
    expect((await real.get("/people/mira-joshi-sample")).status).toBe(200);
  });

  it("does nothing when it is called again in the same night, and works again in the next one", async () => {
    const site = await startSite();
    const scheduler = site.openBrowser();
    expect((await run(scheduler)).body).toEqual({ status: "done" });
    expect((await run(scheduler)).body).toEqual({ status: "already_done" });
    site.passTime(24 * 60);
    expect((await run(scheduler)).body).toEqual({ status: "done" });
  });

  it("can be called again after it stopped in the middle", async () => {
    const site = await startSite();
    await site.database.repositories.taskRuns.start({ task: "nightly", runKey: "2027-01-10", startedAt: site.now() });
    expect((await run(site.openBrowser())).body).toEqual({ status: "done" });
  });
});
