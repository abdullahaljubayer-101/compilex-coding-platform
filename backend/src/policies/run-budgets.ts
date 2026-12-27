/**
 * How much code may run. The sandbox is free up to 5,000 machines and 5 hours of processor time in 30 days, for the
 * whole account at Vercel. These numbers stay below that, so the site stops before the free part ends.
 * The time is what runs out first, because the start of a machine alone takes 3.6 seconds. So the numbers of runs
 * follow from it: about 5 seconds for each.
 */
export interface Budget {
  runsPerDay: number;
  runsPerMonth: number;
  cpuSecondsPerDay: number;
  cpuSecondsPerMonth: number;
  /** Jobs at the same moment. */
  atOnce: number;
}

/** Real accounts and the demo have a part of their own, so one can never use up the other. */
export type Pool = "live" | "demo";
/** Every job counts for the person (or the demo visit), for the IP address and for everyone together. */
export type Payer = "each" | "address" | "everyone";

/** A month is always the last 30 days, so no 30 days in a row can hold more than this. */
export const daysOfMonth = 30;

export const runBudgets: Record<Pool, Record<Payer, Budget>> = {
  live: {
    each: { runsPerDay: 30, runsPerMonth: 300, cpuSecondsPerDay: 150, cpuSecondsPerMonth: 1_500, atOnce: 1 },
    // Many people can share an address, but one address may never take a large part of what is there for everyone.
    address: { runsPerDay: 60, runsPerMonth: 360, cpuSecondsPerDay: 300, cpuSecondsPerMonth: 1_800, atOnce: 3 },
    everyone: { runsPerDay: 200, runsPerMonth: 1_800, cpuSecondsPerDay: 1_000, cpuSecondsPerMonth: 9_000, atOnce: 6 },
  },
  demo: {
    // A visit ends after 24 hours, so it can see two days.
    each: { runsPerDay: 20, runsPerMonth: 40, cpuSecondsPerDay: 100, cpuSecondsPerMonth: 200, atOnce: 1 },
    address: { runsPerDay: 50, runsPerMonth: 200, cpuSecondsPerDay: 250, cpuSecondsPerMonth: 1_000, atOnce: 2 },
    everyone: { runsPerDay: 150, runsPerMonth: 1_320, cpuSecondsPerDay: 750, cpuSecondsPerMonth: 6_600, atOnce: 4 },
  },
};
