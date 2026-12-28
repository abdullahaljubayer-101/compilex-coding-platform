const dhaka = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" });
const dayMs = 24 * 60 * 60_000;

/** The date in Dhaka, like "2027-01-31". Every day of this site starts there. */
export const dayOf = (time: Date): string => dhaka.format(time);

export const daysLater = (day: string, count: number): string =>
  new Date(Date.parse(day) + count * dayMs).toISOString().slice(0, 10);

/** The Monday of the week, like "2027-01-25". */
export function weekOf(time: Date): string {
  const today = dayOf(time);
  const daysSinceMonday = (new Date(today).getUTCDay() + 6) % 7;
  return daysLater(today, -daysSinceMonday);
}

/** The first day of the month, like "2027-01-01". */
export const monthOf = (time: Date): string => `${dayOf(time).slice(0, 7)}-01`;

/** The first day of the next month. */
export const monthAfter = (time: Date): string => `${daysLater(monthOf(time), 31).slice(0, 7)}-01`;

/** The moment when a day starts in Dhaka, which has no summer time. */
export const startOf = (day: string): Date => momentOf(day, "00:00");

/** `time` is what the clock says in Dhaka, like "18:30". */
export const momentOf = (day: string, time: string): Date => new Date(`${day}T${time}:00+06:00`);

/** Until the next day starts in Dhaka. */
export const secondsLeftToday = (time: Date): number =>
  Math.ceil((startOf(daysLater(dayOf(time), 1)).getTime() - time.getTime()) / 1000);
