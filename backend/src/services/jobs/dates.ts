import { dayOf, daysLater, startOf } from "../days.ts";

/** Somebody can apply until the last day ends in Dhaka. */
export const endOfDay = (day: string): Date => startOf(daysLater(day, 1));

export const closingTime = (now: Date, inDays: number): Date => endOfDay(daysLater(dayOf(now), inDays));

/** The last day to apply. */
export const lastDayOf = (closesAt: Date | null): string | null => (closesAt ? dayOf(new Date(closesAt.getTime() - 1)) : null);

export const isOver = ({ closesAt }: { closesAt: Date | null }, now: Date): boolean => closesAt !== null && closesAt <= now;
