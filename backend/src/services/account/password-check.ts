import { fieldError } from "../../app-error.ts";
import { limits } from "../../policies/limits.ts";
import type { AuthProvider } from "../../ports/auth-provider.ts";
import type { User } from "../../ports/user-repository.ts";
import type { Limiter } from "../limiter.ts";

/** Asks for the password again before something important. An open browser alone is not enough. */
export type RequirePassword = (user: User, password: string, field?: string) => Promise<void>;

export function createPasswordCheck(auth: AuthProvider, limiter: Limiter): RequirePassword {
  return async (user, password, field = "password") => {
    await limiter.take(limits.passwordChecksPerUser, user.id);
    const login = await auth.checkPassword(user.email, password);
    if (login?.subject !== user.authSubject) throw fieldError(field, "This is not your password.");
  };
}
