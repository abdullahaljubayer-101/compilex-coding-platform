import { runsLeftSchema } from "@compilex/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { z } from "zod";
import { api, ApiError } from "@/api/client";
import { useMe } from "@/api/me";

export type RunState<Result> =
  | { phase: "idle" }
  | { phase: "waiting" }
  | { phase: "running" }
  | { phase: "done"; result: Result; isSaved: boolean }
  | { phase: "failed"; error: unknown };

const runsLeftKey = ["runs-left"];

export function useRunsLeft(): number | undefined {
  const { user } = useMe();
  const { data } = useQuery({
    queryKey: runsLeftKey,
    queryFn: () => api.get("/compiler/runs-left", runsLeftSchema),
    enabled: user !== null,
  });
  return data?.runsLeftToday;
}

/** Sends code to the judge and follows what happens to it. One run at a time. */
export function useRun<Result>(resultSchema: z.ZodType<Result>) {
  const [state, setState] = useState<RunState<Result>>({ phase: "idle" });
  const queryClient = useQueryClient();
  const current = useRef<AbortController>(null);
  // Nobody waits for the result any more, so the API can stop too.
  useEffect(() => () => current.current?.abort(), []);

  async function run<Body extends object>(path: string, bodySchema: z.ZodType<unknown, Body>, body: Body) {
    if (current.current) return;
    const checked = bodySchema.safeParse(body);
    if (!checked.success) {
      const message = checked.error.issues[0]?.message ?? "Something is missing";
      setState({ phase: "failed", error: new ApiError("invalid_input", message) });
      return;
    }

    const controller = new AbortController();
    current.current = controller;
    setState({ phase: "running" });
    try {
      let isDone = false;
      for await (const event of api.events(path, body, resultSchema, controller.signal)) {
        if (event.event !== "done") {
          setState({ phase: event.event });
          continue;
        }
        isDone = true;
        queryClient.setQueryData(runsLeftKey, { runsLeftToday: event.runsLeftToday });
        setState({ phase: "done", result: event.result, isSaved: event.isSaved });
      }
      if (!isDone) throw new ApiError("offline", "The connection was lost before the result arrived. Please try again.");
    } catch (error) {
      if (controller.signal.aborted) return;
      setState({ phase: "failed", error });
      void queryClient.invalidateQueries({ queryKey: runsLeftKey });
    } finally {
      current.current = null;
    }
  }

  return { state, run, isBusy: state.phase === "waiting" || state.phase === "running" };
}
