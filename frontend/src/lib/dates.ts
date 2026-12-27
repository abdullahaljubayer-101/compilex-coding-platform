const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const month = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export const formatDay = (time: string) => day.format(new Date(time));
export const formatMonth = (time: string) => month.format(new Date(time));

/** "5 minutes ago", "yesterday", and a date for everything older than a month. */
export function formatAgo(time: string, now = Date.now()): string {
  const minutes = Math.round((new Date(time).getTime() - now) / 60_000);
  if (minutes >= -1) return "just now";
  if (minutes > -60) return relative.format(minutes, "minute");
  if (minutes > -24 * 60) return relative.format(Math.round(minutes / 60), "hour");
  if (minutes > -30 * 24 * 60) return relative.format(Math.round(minutes / 60 / 24), "day");
  return formatDay(time);
}
