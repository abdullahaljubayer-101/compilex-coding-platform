import { randomUUID } from "node:crypto";
import { PasswordRefused, type AuthProvider } from "../../ports/auth-provider.ts";

export interface MemoryLogin {
  email: string;
  /** Not hashed, because it lives only in the memory of a test or of a computer without a database. */
  password: string;
  isConfirmed: boolean;
}

export function createMemoryAuthProvider(existing: MemoryLogin[] = []): AuthProvider {
  const logins = new Map(existing.map((login) => [randomUUID() as string, { ...login, email: normalize(login.email) }]));

  const findByEmail = (email: string) => [...logins].find(([, login]) => login.email === normalize(email));

  return {
    findLogin(email) {
      const found = findByEmail(email);
      return Promise.resolve(found ? { subject: found[0], isConfirmed: found[1].isConfirmed } : null);
    },

    createLogin(email, password) {
      const found = findByEmail(email);
      if (found?.[1].isConfirmed) return Promise.resolve(null);

      if (isRefused(password)) return Promise.reject(new PasswordRefused());
      const subject = found?.[0] ?? randomUUID();
      logins.set(subject, { email: normalize(email), password, isConfirmed: true });
      return Promise.resolve({ subject });
    },

    checkPassword(email, password) {
      const found = findByEmail(email);
      const isRight = found?.[1].isConfirmed === true && found[1].password === password;
      return Promise.resolve(isRight ? { subject: found[0] } : null);
    },

    setPassword(subject, newPassword) {
      const login = logins.get(subject);
      if (!login) return Promise.reject(new Error("There is no login with this subject"));
      if (isRefused(newPassword)) return Promise.reject(new PasswordRefused());
      login.password = newPassword;
      return Promise.resolve();
    },
  };
}

/** The rule "letters and digits", which a Supabase project can switch on. */
const isRefused = (password: string) => !/[a-z]/i.test(password) || !/[0-9]/.test(password);

const normalize = (email: string) => email.trim().toLowerCase();
