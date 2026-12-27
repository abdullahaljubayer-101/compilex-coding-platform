import { AppError } from "../../app-error.ts";
import { PasswordRefused } from "../../ports/auth-provider.ts";

/** For `.catch()` after a call that saves a password. */
export function refusePassword(error: unknown, field = "password"): never {
  if (!(error instanceof PasswordRefused)) throw error;
  const message = "This password is too easy to guess. Please choose another one.";
  throw new AppError("invalid_input", message, { fields: { [field]: message }, cause: error });
}
