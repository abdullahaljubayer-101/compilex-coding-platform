import { randomUUID } from "node:crypto";
import { Secret, TOTP } from "otpauth";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createKyselyForPool, createPool } from "../../src/adapters/postgres/connection.ts";
import { createPostgresDatabase } from "../../src/adapters/postgres/database.ts";
import { migrateToLatest } from "../../src/adapters/postgres/migrator.ts";
import { createSupabaseAuthProvider } from "../../src/adapters/supabase/auth-provider.ts";
import { createPreparedDatabase, testServerUrl } from "../helpers/real-postgres.ts";
import { startSite } from "../helpers/start-site.ts";
import { authServerKey, authServerUrl, startGateway } from "../helpers/supabase-auth-server.ts";

/** The other API tests use adapters in memory. This one tells a whole story on a real Postgres and a real login server. */
describe.skipIf(!testServerUrl || !authServerUrl)("an account, with one connection to the database", () => {
  let prepared: Awaited<ReturnType<typeof createPreparedDatabase>>;
  let gateway: Awaited<ReturnType<typeof startGateway>>;

  beforeAll(async () => {
    [prepared, gateway] = await Promise.all([createPreparedDatabase(testServerUrl!), startGateway(authServerUrl!)]);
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
    const auth = createSupabaseAuthProvider({ url: gateway.url, secretKey: authServerKey });
    const site = await startSite({ database: createPostgresDatabase(db), auth });
    await site.services.samplePeople.save();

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

    site.passTime(1);
    expect((await reset.post("/me/delete", { password: newPassword, code: appCode() })).status).toBe(204);
    expect((await reset.get("/me")).body.state).toBe("signed_out");
    expect(await auth.checkPassword(email, newPassword)).not.toBeNull();
  });
});
