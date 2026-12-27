import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSupabaseAuthProvider } from "../../src/adapters/supabase/auth-provider.ts";
import { authServerKey, authServerUrl, startGateway } from "../helpers/supabase-auth-server.ts";
import { describeAuthProvider } from "./auth-provider.contract.ts";

describe.skipIf(!authServerUrl)("with a real login server", () => {
  let gateway: Awaited<ReturnType<typeof startGateway>>;
  let otherApp: SupabaseClient;

  beforeAll(async () => {
    gateway = await startGateway(authServerUrl!);
    otherApp = createClient(gateway.url, authServerKey, { auth: { persistSession: false, autoRefreshToken: false } });
  });
  afterAll(() => gateway.close());

  const createProvider = () => createSupabaseAuthProvider({ url: gateway.url, secretKey: authServerKey });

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
    const { subject } = (await auth.createLogin(email, "correct horse battery"))!;
    const { data } = await otherApp.auth.admin.getUserById(subject);
    expect(data.user?.app_metadata).toMatchObject({ app: "compilex" });

    const browser = createClient(gateway.url, authServerKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: signedIn } = await browser.auth.signInWithPassword({ email, password: "correct horse battery" });
    await auth.checkPassword(email, "correct horse battery");
    await auth.findLogin(email);
    expect((await browser.auth.getUser(signedIn.session!.access_token)).error).toBeNull();
  });

  it("does not repeat an email address when something fails", async () => {
    const closed = createSupabaseAuthProvider({ url: gateway.url, secretKey: "wrong" });
    await expect(closed.findLogin("someone@example.com")).rejects.not.toThrow("someone@example.com");
  });
});
