import { levelOf, levelStartsAt } from "@compilex/shared";

export function LevelMeter({ xp }: { xp: number }) {
  const level = levelOf(xp);
  const [start, end] = [levelStartsAt(level), levelStartsAt(level + 1)];
  return (
    <div className="space-y-2">
      <p className="flex justify-between gap-4 text-sm">
        <span className="font-medium">Level {level}</span>
        <span className="text-muted-foreground">
          {(end - xp).toLocaleString("en")} XP to level {level + 1}
        </span>
      </p>
      {/* The words above say the same. The width is an attribute, because the security headers forbid styles in the page. */}
      <svg aria-hidden viewBox="0 0 100 2" preserveAspectRatio="none" className="h-2 w-full overflow-hidden rounded-full bg-compilex-gray-dark">
        <rect width={(100 * (xp - start)) / (end - start)} height="2" className="fill-emerald-400" />
      </svg>
    </div>
  );
}
