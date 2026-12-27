import { AppError } from "../../app-error.ts";
import { PasswordRefused } from "../../ports/auth-provider.ts";

/** For `.catch()` after a call that saves a password. A code from an email was used up by then. */
export function refusePassword(error: unknown, field = "password"): never {
  if (!(error instanceof PasswordRefused)) throw error;
  const message = "This password is too easy to guess. Please start again with another one.";
  throw new AppError("invalid_input", message, { fields: { [field]: message }, cause: error });
}
