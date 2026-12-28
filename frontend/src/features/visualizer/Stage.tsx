import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { scrollSmoothly } from "@/lib/scroll";
import { speeds, usePlayer, type Player, type Speed } from "./use-player";

interface StageProps<Step extends { text: string }> {
  title: string;
  steps: Step[];
  /** What the colors mean. */
  legend: { color: string; label: string }[];
  /** After somebody has changed the input. On a phone the picture is above the form and could be out of sight. */
  comesIntoView: boolean;
  children: (step: Step) => ReactNode;
}

/** The picture of one step, what happens in it, and the buttons to go through all of them. */
export function Stage<Step extends { text: string }>({ title, steps, legend, comesIntoView, children }: StageProps<Step>) {
  const player = usePlayer(steps.length);
  const step = steps[player.position]!;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (comesIntoView) scrollSmoothly(box.current, "nearest");
  }, [comesIntoView]);

  return (
    <div ref={box} className="scroll-my-24">
      <Panel aria-label={title} className="space-y-5 p-4 sm:p-6">
        <div className="flex min-h-56 items-center justify-center rounded-lg bg-compilex-dark p-3 sm:p-5">{children(step)}</div>
        <ul aria-label="Colors" className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
          {legend.map(({ color, label }) => (
            <li key={label} className="flex items-center gap-1.5">
              <svg viewBox="0 0 10 10" className="size-3" aria-hidden>
                <rect width="10" height="10" rx="2" className={color} />
              </svg>
              {label}
            </li>
          ))}
        </ul>
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">
            Step {player.position + 1} of {steps.length}
          </p>
          {/* While it plays, a screen reader could not keep up. It reads each step that somebody opens alone. */}
          <p aria-live={player.isPlaying ? "off" : "polite"} className="min-h-14 leading-7">
            {step.text}
          </p>
        </div>
        <Controls player={player} />
      </Panel>
    </div>
  );
}

function Controls({ player }: { player: Player }) {
  const { isPlaying, isAtStart, isAtEnd, speed, setSpeed, toggle, restart, back, forward } = player;
  const speedId = useId();
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div role="group" aria-label="Steps" className="flex flex-wrap gap-2">
        <Button onClick={toggle} className="w-24">
          {isPlaying ? <Pause aria-hidden /> : <Play aria-hidden />} {isPlaying ? "Pause" : "Play"}
        </Button>
        <StepButton isOff={isAtStart} onClick={back}>
          <ChevronLeft aria-hidden /> Back
        </StepButton>
        <StepButton isOff={isAtEnd} onClick={forward}>
          Forward <ChevronRight aria-hidden />
        </StepButton>
        <StepButton isOff={isAtStart} onClick={restart}>
          <RotateCcw aria-hidden /> Restart
        </StepButton>
      </div>
      <div className="flex items-center gap-2">
        <label htmlFor={speedId} className="text-sm">
          Speed
        </label>
        <select
          id={speedId}
          value={speed}
          onChange={(event) => setSpeed(event.target.value as Speed)}
          className="h-10 rounded-md border border-compilex-gray-light bg-compilex-dark-lighter px-3 text-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden md:text-sm"
        >
          {speeds.map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

/** Stays reachable with the keyboard at the first and the last step, so the focus does not jump away. */
const StepButton = ({ isOff, onClick, ...props }: Omit<ButtonProps, "onClick"> & { isOff: boolean; onClick: () => void }) => (
  <Button variant="outline" aria-disabled={isOff} onClick={() => !isOff && onClick()} className="aria-disabled:opacity-50" {...props} />
);
