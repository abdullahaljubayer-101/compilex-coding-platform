import { createClient, type AuthError, type SupabaseClient } from "@supabase/supabase-js";
import { PasswordRefused, type AuthProvider } from "../../ports/auth-provider.ts";

export interface SupabaseOptions {
  url: string;
  /** Opens everything in the project. It must never reach the browser. */
  secretKey: string;
}

/**
 * Uses Supabase Auth only to look after emails and passwords. Codes, emails and sessions are ours, because the
 * project is shared: its email templates and its sessions belong to other apps too.
 */
export function createSupabaseAuthProvider({ url, secretKey }: SupabaseOptions): AuthProvider {
  const connect = (): SupabaseClient =>
    createClient(url, secretKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
  const { admin } = connect().auth;

  const findLogin: AuthProvider["findLogin"] = async (email) => {
    // There is no "find by email". Making a link is the documented call that takes an email, creates nobody and
    // sends nothing. The link itself is thrown away.
    const { data, error } = await admin.generateLink({ type: "recovery", email });
    if (error?.code === "user_not_found") return null;
    if (error) throw failure("look up a login", error);
    return { subject: data.user.id, isConfirmed: Boolean(data.user.email_confirmed_at) };
  };

  return {
    findLogin,

    async createLogin(email, password) {
      const created = await admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: { app: "compilex" },
      });
      if (!created.error) return { subject: created.data.user.id };
      if (created.error.code !== "email_exists") throw failure("create a login", created.error);

      const login = await findLogin(email);
      if (!login || login.isConfirmed) return null;
      // Both in one call, so there is no moment in which the older password works.
      const { error } = await admin.updateUserById(login.subject, { password, email_confirm: true });
      if (error) throw failure("confirm a login", error);
      return { subject: login.subject };
    },

    async checkPassword(email, password) {
      // A client of its own, because it keeps the session of the person who signs in.
      const { data, error } = await connect().auth.signInWithPassword({ email, password });
      if (error?.code === "invalid_credentials" || error?.code === "email_not_confirmed") return null;
      if (error) throw failure("check a password", error);

      // We only wanted to know whether the password is right. "local" ends this session and no other one.
      const ended = await admin.signOut(data.session.access_token, "local");
      if (ended.error) throw failure("end the session of a password check", ended.error);
      return { subject: data.user.id };
    },

    async setPassword(subject, newPassword) {
      const { error } = await admin.updateUserById(subject, { password: newPassword });
      if (error) throw failure("set a password", error);
    },
  };
}

/** Keeps the code, which says enough, and leaves out the message, which could repeat an email address. */
function failure(step: string, { code, status }: AuthError): Error {
  if (code === "weak_password") return new PasswordRefused("The login service refused the password");
  return new Error(`Supabase Auth could not ${step} (${code ?? "no code"}, status ${status ?? "none"})`);
}
