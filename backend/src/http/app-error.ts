import type { ErrorCode } from "@compilex/shared";

const statusByCode: Record<ErrorCode, number> = {
  invalid_input: 400,
  not_found: 404,
  too_large: 413,
  unavailable: 503,
  internal_error: 500,
};

/** An error that the person may see. Every other error is answered as `internal_error`, without details. */
export class AppError extends Error {
  override readonly name = "AppError";
  readonly code: ErrorCode;
  readonly fields: Record<string, string> | undefined;

  constructor(code: ErrorCode, message: string, options: { fields?: Record<string, string>; cause?: unknown } = {}) {
    super(message, { cause: options.cause });
    this.code = code;
    this.fields = options.fields;
  }

  get status(): number {
    return statusByCode[this.code];
  }
}
