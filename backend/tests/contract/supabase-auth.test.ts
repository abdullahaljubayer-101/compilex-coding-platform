import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSupabaseAuthProvider } from "../../src/adapters/supabase/auth-provider.ts";
import { testServerKey, authServerUrl, startGateway } from "../helpers/supabase-servers.ts";
import { describeAuthProvider } from "./auth-provider.contract.ts";

describe.skipIf(!authServerUrl)("with a real login server", () => {
  let gateway: Awaited<ReturnType<typeof startGateway>>;
  let otherApp: ReturnType<typeof connectOtherApp>;

  beforeAll(async () => {
    gateway = await startGateway({ auth: authServerUrl });
    otherApp = connectOtherApp();
  });
  afterAll(() => gateway.close());

  const connectOtherApp = () =>
    createClient(gateway.url, testServerKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const createProvider = () => createSupabaseAuthProvider({ url: gateway.url, secretKey: testServerKey });

  describeAuthProvider("Supabase Auth", async (logins) => {
    for (const { email, password, isConfirmed } of logins) {
      const { error } = await otherApp.auth.admin.createUser({ email, password, email_confirm: isConfirmed });
      if (error) throw error;
    }
    return createProvider();
  });

  it("marks only the logins that it created, and leaves the sessions of other apps open", async () => {
    const auth = createProvider();
    const email = `person-${crypto.randomUUID()}@example.com`;
    const { subject } = (await auth.createLogin(email, "correct horse battery 9"))!;
    const { data } = await otherApp.auth.admin.getUserById(subject);
    expect(data.user?.app_metadata).toMatchObject({ app: "compilex" });

    const browser = connectOtherApp();
    const { data: signedIn } = await browser.auth.signInWithPassword({ email, password: "correct horse battery 9" });
    await auth.checkPassword(email, "correct horse battery 9");
    await auth.findLogin(email);
    expect((await browser.auth.getUser(signedIn.session!.access_token)).error).toBeNull();
  });

  it("does not repeat an email address when something fails", async () => {
    const closed = createSupabaseAuthProvider({ url: gateway.url, secretKey: "wrong" });
    await expect(closed.findLogin("someone@example.com")).rejects.not.toThrow("someone@example.com");
  });
});
