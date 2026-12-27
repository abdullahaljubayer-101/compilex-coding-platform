const dhaka = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" });
const dayMs = 24 * 60 * 60_000;

/** The date in Dhaka, like "2027-01-31". Every day of this site starts there. */
export const dayOf = (time: Date): string => dhaka.format(time);

export const daysLater = (day: string, count: number): string =>
  new Date(Date.parse(day) + count * dayMs).toISOString().slice(0, 10);

/** Until the next day starts in Dhaka, which has no summer time. */
export const secondsLeftToday = (time: Date): number =>
  Math.ceil((Date.parse(`${daysLater(dayOf(time), 1)}T00:00:00+06:00`) - time.getTime()) / 1000);
