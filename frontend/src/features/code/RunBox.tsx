import type { ErrorCode } from "@compilex/shared";
import { Ban, CircleX, CloudOff, Hourglass, LoaderCircle, type LucideIcon } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { ApiError, messageOf } from "@/api/client";
import { cn } from "@/lib/utils";
import type { RunState } from "./use-run";

const tones = {
  good: "text-emerald-400",
  bad: "text-compilex-red-light",
  warning: "text-amber-300",
  quiet: "text-gray-300",
};

interface HeadlineProps {
  Icon: LucideIcon;
  tone: keyof typeof tones;
  title: string;
  children?: ReactNode;
}

/** What happened, in a few words, and what to do about it. */
export function Headline({ Icon, tone, title, children }: HeadlineProps) {
  return (
    <div className="flex gap-3">
      <Icon
        className={cn("mt-0.5 size-5 shrink-0", tones[tone], Icon === LoaderCircle && "animate-spin motion-reduce:animate-none")}
        aria-hidden
      />
      <div className="min-w-0 space-y-1">
        <p className={cn("font-semibold", tones[tone])}>{title}</p>
        {children && <div className="text-sm leading-6 text-gray-300">{children}</div>}
      </div>
    </div>
  );
}

/** The place where the result of a run appears. Screen readers hear each change. */
export function RunBox<Result>({ state, idle, children }: { state: RunState<Result>; idle: string; children: (result: Result, isSaved: boolean) => ReactNode }) {
  const box = useRef<HTMLElement>(null);
  const isOver = state.phase === "done" || state.phase === "failed";
  useEffect(() => {
    // On a phone the result is often below the edge of the screen.
    if (isOver) box.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [isOver]);

  return (
    <section
      ref={box}
      aria-label="Result"
      aria-live="polite"
      className="scroll-my-32 space-y-4 rounded-md border border-compilex-gray-light bg-compilex-dark p-4"
    >
      {state.phase === "idle" && <p className="text-sm text-muted-foreground">{idle}</p>}
      {state.phase === "waiting" && (
        <Headline Icon={Hourglass} tone="quiet" title="Waiting for a free machine">
          Others are running code right now. Yours starts by itself in a moment.
        </Headline>
      )}
      {state.phase === "running" && <Headline Icon={LoaderCircle} tone="quiet" title="Running your code" />}
      {state.phase === "failed" && <Failure error={state.error} />}
      {state.phase === "done" && children(state.result, state.isSaved)}
    </section>
  );
}

const failures: Partial<Record<ErrorCode | "offline", { Icon: LucideIcon; title: string }>> = {
  judge_busy: { Icon: Hourglass, title: "All machines are busy" },
  judge_used_up: { Icon: Ban, title: "The free computing time is used up" },
  judge_unavailable: { Icon: CloudOff, title: "Running code is not available" },
  too_many_requests: { Icon: Ban, title: "A limit is reached" },
  offline: { Icon: CloudOff, title: "No connection" },
};

function Failure({ error }: { error: unknown }) {
  const known = error instanceof ApiError ? failures[error.code] : undefined;
  return (
    <Headline Icon={known?.Icon ?? CircleX} tone="warning" title={known?.title ?? "This did not run"}>
      {(error instanceof ApiError && Object.values(error.fields)[0]) || messageOf(error)}
    </Headline>
  );
}

/** Text of a program, exactly as it was printed. */
export function Printed({ title, label = title, text }: { title: string; label?: string; text: string }) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-gray-300">{title}</p>
      {/* It can be wide and long, so it scrolls, and `tabIndex` lets the keyboard scroll it too. */}
      <pre
        role="group"
        aria-label={label}
        tabIndex={0}
        className="max-h-80 overflow-auto rounded-md bg-black/25 p-3 text-sm leading-6 text-gray-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
      >
        {text}
      </pre>
    </div>
  );
}

export function UsedUp({ cpuMs, memoryMb }: { cpuMs: number | null; memoryMb: number | null }) {
  const parts = [cpuMs !== null && (cpuMs < 1_000 ? `${Math.max(1, Math.round(cpuMs))} ms` : `${(cpuMs / 1000).toFixed(1)} s`), memoryMb !== null && `${Math.round(memoryMb)} MB`];
  const text = parts.filter(Boolean).join(", ");
  return text && <p className="text-sm text-muted-foreground">Used: {text}</p>;
}
