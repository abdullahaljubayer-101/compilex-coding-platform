const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const dateOnly = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });
const monthInDhaka = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "Asia/Dhaka" });
const dayAndTime = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export const formatDay = (time: string) => day.format(new Date(time));
export const formatMonth = (time: string) => month.format(new Date(time));

/** For a date without a time, like "2027-01-31". It is the same date everywhere, so no time zone may move it. */
export const formatDate = (date: string) => dateOnly.format(new Date(`${date}T00:00:00Z`));

/** For the first moment of a month, which is still the month before in most other places. */
export const formatMonthInDhaka = (time: string) => monthInDhaka.format(new Date(time));

/** The last minute before the end, because "until Sunday 23:59" is clearer than "until Monday 00:00". */
export const formatEnd = (time: string) => dayAndTime.format(new Date(new Date(time).getTime() - 60_000)).replace(" at ", ", ");

/** "5 minutes ago", "yesterday", and a date for everything older than a month. */
export function formatAgo(time: string, now = Date.now()): string {
  const minutes = Math.round((new Date(time).getTime() - now) / 60_000);
  if (minutes >= -1) return "just now";
  if (minutes > -60) return relative.format(minutes, "minute");
  if (minutes > -24 * 60) return relative.format(Math.round(minutes / 60), "hour");
  if (minutes > -30 * 24 * 60) return relative.format(Math.round(minutes / 60 / 24), "day");
  return formatDay(time);
}
