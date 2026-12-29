import type { Badge } from "@compilex/shared";
import { Blocks, CalendarCheck, CalendarHeart, Gem, GraduationCap, Languages, Sparkles, Trophy, type LucideIcon } from "lucide-react";

export const badgeIcons: Record<Badge, LucideIcon> = {
  first_solve: Sparkles,
  streak_7: CalendarCheck,
  streak_30: CalendarHeart,
  five_languages: Languages,
  all_categories: Blocks,
  weekly_winner: Trophy,
  xp_1000: Gem,
  course_finisher: GraduationCap,
};
