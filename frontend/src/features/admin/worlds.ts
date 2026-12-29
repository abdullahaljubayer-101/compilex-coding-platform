import type { World } from "@compilex/shared";

export const worlds = [
  { id: "real", label: "Real" },
  { id: "sample", label: "Made up" },
] as const satisfies { id: World; label: string }[];
