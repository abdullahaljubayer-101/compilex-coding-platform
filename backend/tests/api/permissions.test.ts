import { describe, expect, it } from "vitest";
import { callerKinds, isAllowed, permissions, type Action, type CallerKind } from "../../src/policies/permissions.ts";
import { cronJob, route } from "../../src/http/route.ts";
import { startSite, type Site } from "../helpers/start-site.ts";

const visitId = "0b7c1f0e-7d52-4a57-9c2f-3f6f6a0d1c11";

async function browserOf(site: Site, kind: CallerKind) {
  const browser = site.openBrowser();
  if (kind === "signed_out") return browser;
  if (kind === "half_signed_in") {
    await site.enterAs(browser, await site.addUser(), "pending_second_step");
    return browser;
  }
  const isDemo = kind.startsWith("demo_");
  const role = kind.replace("demo_", "") as "learner" | "employer" | "admin";
  await site.enterAs(browser, isDemo ? await site.addDemoUser(visitId, { role }) : await site.addUser({ role }));
  return browser;
}

/** One small route for each action, so the table is tested without the work of the real routes. */
const probeRoutes = Object.keys(permissions).map((action) =>
  route({
    method: "post",
    path: `/probe/${action}`,
    about: "Only for this test",
    allow: action as Action,
    handle: () => Promise.resolve({ ok: true }),
  }),
);

describe("the permission table", () => {
  it.each(callerKinds)("is followed for every action of %s", async (kind) => {
    const site = await startSite({ extraRoutes: probeRoutes });
    const browser = await browserOf(site, kind);

    for (const action of Object.keys(permissions) as Action[]) {
      const { status, body } = await browser.post(`/probe/${action}`);
      const needsTwoStep = kind === "admin" && action.startsWith("admin.");
      if (isAllowed(kind, action) && !needsTwoStep) {
        expect([action, status]).toEqual([action, 200]);
      } else {
        expect([action, status]).toEqual([action, kind === "signed_out" || kind === "half_signed_in" ? 401 : 403]);
        expect(body.error.message).not.toBe("");
      }
    }
  });

  it("is used by every route, and no address is used twice", async () => {
    const { routes } = await startSite();
    expect(routes.length).toBeGreaterThan(0);
    for (const { allow } of routes) expect([...Object.keys(permissions), cronJob]).toContain(allow);

    const addresses = routes.map(({ method, path }) => `${method} ${path}`);
    expect(new Set(addresses).size).toBe(addresses.length);
  });

  it("refuses a changing request that does not come from our own pages", async () => {
    const site = await startSite();
    const browser = await browserOf(site, "learner");

    const withoutHeader = await browser.post("/auth/sign-out", {}, { "X-CompileX": "" });
    const fromElsewhere = await browser.post("/auth/sign-out", {}, { Origin: "https://evil.example" });
    const fromNowhere = await browser.post("/auth/sign-out", {}, { Origin: "null" });
    for (const { status } of [withoutHeader, fromElsewhere, fromNowhere]) expect(status).toBe(403);
    expect((await browser.get("/me")).body.state).toBe("signed_in");
  });
});
