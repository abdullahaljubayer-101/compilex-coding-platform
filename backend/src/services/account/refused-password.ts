import { AppError } from "../../app-error.ts";
import { PasswordRefused } from "../../ports/auth-provider.ts";

/** For `.catch()` after a call that saves a password. The code was used up by then, so the person needs a new one. */
export function refusePassword(error: unknown): never {
  if (!(error instanceof PasswordRefused)) throw error;
  const message = "This password is too easy to guess. Please start again with another one.";
  throw new AppError("invalid_input", message, { fields: { password: message }, cause: error });
}
