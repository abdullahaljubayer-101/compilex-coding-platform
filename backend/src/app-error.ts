import type { ErrorCode } from "@compilex/shared";

const statusByCode: Record<ErrorCode, number> = {
  invalid_input: 400,
  sign_in_needed: 401,
  second_step_needed: 401,
  wrong_credentials: 401,
  wrong_code: 400,
  not_allowed: 403,
  demo_limited: 403,
  two_step_needed: 403,
  not_found: 404,
  too_large: 413,
  too_many_requests: 429,
  demo_full: 503,
  unavailable: 503,
  judge_busy: 503,
  judge_used_up: 503,
  judge_unavailable: 503,
  assistant_used_up: 503,
  assistant_unavailable: 503,
  agreement_needed: 403,
  internal_error: 500,
};

interface AppErrorOptions {
  fields?: Record<string, string>;
  retryAfterSeconds?: number;
  cause?: unknown;
}

/** An error that the person may see. Every other error is answered as `internal_error`, without details. */
export class AppError extends Error {
  override readonly name = "AppError";
  readonly code: ErrorCode;
  readonly fields: Record<string, string> | undefined;
  readonly retryAfterSeconds: number | undefined;

  constructor(code: ErrorCode, message: string, { fields, retryAfterSeconds, cause }: AppErrorOptions = {}) {
    super(message, { cause });
    this.code = code;
    this.fields = fields;
    this.retryAfterSeconds = retryAfterSeconds;
  }

  get status(): number {
    return statusByCode[this.code];
  }
}

/** For a single input that the server refuses, shown next to that input. */
export function fieldError(field: string, message: string): AppError {
  return new AppError("invalid_input", "Please check the marked fields.", { fields: { [field]: message } });
}
