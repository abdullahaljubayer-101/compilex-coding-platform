import { levelOf, levelStartsAt } from "@compilex/shared";
import { Meter } from "@/components/Meter";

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
      <Meter part={(xp - start) / (end - start)} />
    </div>
  );
}
