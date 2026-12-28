import { useEffect, useState } from "react";

/** How long one picture stays, in milliseconds. */
export const speeds = [
  { id: "slow", label: "Slow", pause: 2500 },
  { id: "normal", label: "Normal", pause: 1200 },
  { id: "fast", label: "Fast", pause: 400 },
] as const;
export type Speed = (typeof speeds)[number]["id"];

/** Goes through a number of pictures, by itself or step by step. */
export function usePlayer(count: number) {
  const [position, setPosition] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>("normal");
  const last = count - 1;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(() => {
      setPosition(position + 1);
      if (position + 1 >= last) setIsPlaying(false);
    }, speeds.find(({ id }) => id === speed)!.pause);
    return () => clearTimeout(timer);
  }, [isPlaying, position, last, speed]);

  /** Whoever steps wants to look, so it stops playing. */
  function goTo(wanted: number) {
    setIsPlaying(false);
    setPosition(Math.min(last, Math.max(0, wanted)));
  }

  return {
    position,
    isPlaying,
    speed,
    setSpeed,
    isAtStart: position === 0,
    isAtEnd: position === last,
    restart: () => goTo(0),
    back: () => goTo(position - 1),
    forward: () => goTo(position + 1),
    toggle: () => {
      // At the end, it begins again.
      if (!isPlaying && position === last) setPosition(0);
      setIsPlaying(!isPlaying);
    },
  };
}
export type Player = ReturnType<typeof usePlayer>;
