import type { AiFailure } from "./ai-provider.ts";

/** An AI company that needs a break. All instances of the API share this, so they do not all find it out again. */
export interface AiRest {
  /** The id of the `AiProvider`. */
  provider: string;
  until: Date;
  reason: AiFailure;
  /** For the admin page. */
  detail: string;
}

export interface AiRestRepository {
  /** Also those that are over, until they are replaced. */
  list(): Promise<AiRest[]>;
  save(rest: AiRest): Promise<void>;
}
