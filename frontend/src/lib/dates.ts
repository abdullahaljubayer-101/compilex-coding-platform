const moment = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const dateOnly = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });
const monthInDhaka = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "Asia/Dhaka" });
const endHere = endFormat();
const endInDhaka = endFormat("Asia/Dhaka");
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** "3 Jan, 14:05", where the reader is. */
export const formatMoment = (time: string) => moment.format(new Date(time));
export const formatDay = (time: string) => day.format(new Date(time));
export const formatMonth = (time: string) => month.format(new Date(time));

/** For a date without a time, like "2027-01-31". It is the same date everywhere, so no time zone may move it. */
export const formatDate = (date: string) => dateOnly.format(new Date(`${date}T00:00:00Z`));

/** For the first moment of a month, which is still the month before in most other places. */
export const formatMonthInDhaka = (time: string) => monthInDhaka.format(new Date(time));

/**
 * When a week or a month ends: "Sunday 3 January, 23:59 in Dhaka (17:59 where you are)". Weeks and months follow Dhaka,
 * so that comes first, and the own time only where it is another one.
 * It is the last minute before the end, because "until Sunday 23:59" is clearer than "until Monday 00:00".
 */
export function formatEnd(time: string): string {
  const lastMinute = new Date(new Date(time).getTime() - 60_000);
  const [there, here] = [endInDhaka(lastMinute), endHere(lastMinute)];
  const end = `${there.day}, ${there.clock} in Dhaka`;
  if (here.day !== there.day) return `${end} (${here.day}, ${here.clock} where you are)`;
  return here.clock === there.clock ? end : `${end} (${here.clock} where you are)`;
}

/** Without a zone, it is the one of the visitor. */
function endFormat(timeZone?: string) {
  const day = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone });
  const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone });
  return (time: Date) => ({ day: day.format(time), clock: clock.format(time) });
}

/** "in 2 minutes", "tomorrow", "in 3 days". */
export function formatUntil(time: string, now = Date.now()): string {
  const minutes = Math.ceil((new Date(time).getTime() - now) / 60_000);
  if (minutes < 1) return "in a moment";
  if (minutes < 60) return relative.format(minutes, "minute");
  if (minutes < 24 * 60) return relative.format(Math.round(minutes / 60), "hour");
  return relative.format(Math.round(minutes / 60 / 24), "day");
}

/** A day in Dhaka, like "2027-01-31", counted from today. For a field with a date. */
export const dayInDhaka = (daysFromNow: number, now = Date.now()): string =>
  new Date(now + (daysFromNow * 24 + 6) * 60 * 60_000).toISOString().slice(0, 10);

/** "5 minutes ago", "yesterday", and a date for everything older than a month. */
export function formatAgo(time: string, now = Date.now()): string {
  const minutes = Math.round((new Date(time).getTime() - now) / 60_000);
  if (minutes >= -1) return "just now";
  if (minutes > -60) return relative.format(minutes, "minute");
  if (minutes > -24 * 60) return relative.format(Math.round(minutes / 60), "hour");
  if (minutes > -30 * 24 * 60) return relative.format(Math.round(minutes / 60 / 24), "day");
  return formatDay(time);
}
