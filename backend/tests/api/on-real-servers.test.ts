import { randomUUID } from "node:crypto";
import { Secret, TOTP } from "otpauth";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createKyselyForPool, createPool } from "../../src/adapters/postgres/connection.ts";
import { createPostgresDatabase } from "../../src/adapters/postgres/database.ts";
import { migrateToLatest } from "../../src/adapters/postgres/migrator.ts";
import { createSupabaseAuthProvider } from "../../src/adapters/supabase/auth-provider.ts";
import { twoSum } from "../../content/problems/two-sum.ts";
import { prepareProblem } from "../../src/services/judge/prepare.ts";
import { answer, python } from "../helpers/learning.ts";
import { createPreparedDatabase, testServerUrl } from "../helpers/real-postgres.ts";
import { startSite } from "../helpers/start-site.ts";
import { reportOf } from "../helpers/test-code-runner.ts";
import { testServerKey, authServerUrl, startGateway } from "../helpers/supabase-servers.ts";

/** The other API tests use adapters in memory. This one tells a whole story on a real Postgres and a real login server. */
describe.skipIf(!testServerUrl || !authServerUrl)("an account, with one connection to the database", () => {
  let prepared: Awaited<ReturnType<typeof createPreparedDatabase>>;
  let gateway: Awaited<ReturnType<typeof startGateway>>;

  beforeAll(async () => {
    [prepared, gateway] = await Promise.all([createPreparedDatabase(testServerUrl!), startGateway({ auth: authServerUrl })]);
  });
  afterAll(async () => {
    gateway.close();
    await prepared.drop();
  });

  it("is created, secured, reset and deleted, while a demo visitor sees nothing of it", async () => {
    const db = createKyselyForPool(
      createPool({ url: prepared.appUrl, caCertificate: undefined, maxConnections: 1, onIdleError: () => {} }),
    );
    await migrateToLatest(db);
    const auth = createSupabaseAuthProvider({ url: gateway.url, secretKey: testServerKey });
    const site = await startSite({ database: createPostgresDatabase(db), auth });
    await site.services.sampleWorld.save();

    const email = `nadia-${randomUUID()}@example.com`;
    const [password, newPassword] = ["correct horse battery 9", "another long password 9"];
    const owner = site.openBrowser();

    const { challengeId } = (await owner.post("/auth/sign-up", { email, displayName: "Nadia", role: "learner" })).body;
    const code = await site.readCode(email);
    expect((await owner.post("/auth/sign-up/confirm", { challengeId, code })).body.next).toBe("choose_password");
    expect((await owner.post("/auth/sign-up/confirm", { challengeId, code, password })).body.next).toBe("done");
    expect((await owner.post("/auth/sign-up/confirm", { challengeId, code, password })).status).toBe(400);

    const { secret } = (await owner.post("/me/two-factor/start", { password })).body;
    const appCode = () => new TOTP({ secret: Secret.fromBase32(secret) }).generate({ timestamp: site.now().getTime() });
    const { recoveryCodes } = (await owner.post("/me/two-factor/confirm", { code: appCode() })).body;
    expect(recoveryCodes).toHaveLength(8);

    // Postgres cannot store this character. That must be a clear answer and not a broken server.
    const profile = { displayName: "Nadia", username: "nadia", bio: "a\0b", links: { website: null, github: null, linkedin: null }, isPublic: true };
    expect((await owner.patch("/me/profile", profile)).status).toBe(400);
    expect((await owner.get("/people/nadia%00")).status).toBe(404);

    const reset = site.openBrowser();
    const asked = (await reset.post("/auth/forgot", { email })).body;
    const resetCode = await site.readCode(email);
    const input = { challengeId: asked.challengeId, code: resetCode, password: newPassword };
    expect((await reset.post("/auth/reset", input)).body.next).toBe("second_step");
    expect((await reset.post("/auth/second-step", { code: recoveryCodes[0] })).body.next).toBe("done");
    expect((await owner.get("/me")).body.state).toBe("signed_out");
    expect((await site.openBrowser().post("/auth/sign-in", { email, password })).status).toBe(401);

    const demo = site.openBrowser();
    expect((await demo.post("/demo/enter", { role: "admin" })).status).toBe(204);
    expect((await demo.get("/admin/users")).body.total).toBe(43);
    expect((await demo.get("/admin/users?search=nadia")).body.total).toBe(0);
    expect((await demo.get("/admin/users?search=nadia%00")).status).toBe(400);

    // Solving a problem writes several rows together, and with one connection nothing may wait for a second one.
    const expected = new Map(prepareProblem(twoSum, "only for tests").tests.map((test) => [test.input, test.expected]));
    site.judge.answerWith(({ inputs }) => reportOf(inputs.map((input) => ({ output: expected.get(input)! }))));
    for (const [browser, xp] of [[demo, 0], [reset, 50]] as const) {
      const solve = () => browser.post("/problems/two-sum/submissions", { language: "c", code: "right" });
      const done = (result: object) => expect.arrayContaining([expect.objectContaining({ event: "done", result: expect.objectContaining(result) })]);
      expect((await solve()).body).toEqual(done({ verdict: "accepted", xp }));
      const again = await Promise.all([solve(), solve(), solve()]);
      for (const { body } of again) expect(body).toEqual(done({ verdict: "accepted", xp: 0, bonusXp: 0 }));
      expect((await browser.send("PUT", "/problems/two-sum/drafts/c", { code: "right" })).status).toBe(204);
      expect((await browser.send("PUT", "/bookmarks/problem/two-sum")).status).toBe(204);
      const { problems, progress } = (await browser.get("/problems")).body;
      expect(problems[0]).toMatchObject({ slug: "two-sum", state: "solved", isBookmarked: true });
      expect(progress.solved).toBe(1);
      expect((await browser.get("/problems/two-sum")).body.lastSolvers).toHaveLength(5);
    }

    // The same for a quiz: eight attempts at the same moment on one connection bring the points once.
    const [lesson] = python.lessons;
    const seenBefore = (await site.openBrowser().get(`/courses/${python.slug}`)).body.learners;
    // In the demo, the learner of the same visit has begun the course too.
    for (const [browser, xp, others] of [[demo, 0, 1], [reset, 10, 0]] as const) {
      const results = await Promise.all(Array.from({ length: 8 }, () => answer(browser, python.slug, lesson!.slug)));
      expect(results.reduce((sum, result) => sum + result.xp, 0)).toBe(xp);
      const { learners, lastLearners, passed } = (await browser.get(`/courses/${python.slug}`)).body;
      expect(passed).toBe(1);
      expect(lastLearners[0]).toMatchObject({ isSample: false, passed: 1 });
      expect(learners).toBe(seenBefore + others + 1);
    }

    // The boards count in the database, so this is the place to see them with its real calendar and numbers.
    const { username } = (await reset.get("/me")).body.user;
    expect((await reset.send("PUT", `/people/${username}/follow`)).status).toBe(400);
    expect((await reset.send("PUT", "/people/mira-joshi-sample/follow")).status).toBe(204);
    await site.services.nightly.run();
    for (const board of ["?board=all", "?board=month", "?board=improvers", "/friends"]) {
      const seen = (await reset.get(`/leaderboard${board}`)).body;
      expect([board, seen.you]).toEqual([board, expect.objectContaining({ username, solved: 1, streak: 1, isYou: true })]);
      expect(JSON.stringify((await demo.get(`/leaderboard${board}`)).body)).not.toContain(username);
    }
    expect((await reset.get(`/people/${username}`)).body.learner).toMatchObject({ solved: 1, following: 1, badges: expect.arrayContaining([expect.objectContaining({ badge: "first_solve" })]) });

    site.passTime(1);
    expect((await reset.post("/me/delete", { password: newPassword, code: appCode() })).status).toBe(204);
    expect((await reset.get("/me")).body.state).toBe("signed_out");
    expect(await auth.checkPassword(email, newPassword)).not.toBeNull();
  });
});
