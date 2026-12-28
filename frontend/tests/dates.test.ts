import { afterEach, describe, expect, it, vi } from "vitest";

const ownZone = process.env["TZ"];
afterEach(() => {
  if (ownZone === undefined) delete process.env["TZ"];
  else process.env["TZ"] = ownZone;
});

/** The functions as they work on a computer in another part of the world. */
async function datesIn(timeZone: string) {
  process.env["TZ"] = timeZone;
  vi.resetModules();
  const dates = await import("../src/lib/dates.ts");
  // Otherwise a test could pass although the zone was never used.
  expect(new Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(timeZone);
  return dates;
}

const zones = ["Asia/Dhaka", "Europe/Dublin", "America/New_York", "Pacific/Kiritimati", "Pacific/Pago_Pago"];

describe("a date without a time", () => {
  it.each(zones)("is the same day in %s", async (zone) => {
    const { formatDate } = await datesIn(zone);
    expect(formatDate("2026-12-28")).toBe("28 Dec 2026");
    expect(formatDate("2027-01-01")).toBe("1 Jan 2027");
  });
});

describe("days and moments that are still to come", () => {
  it.each(zones)("follow Dhaka for a deadline, in %s", async (zone) => {
    const { dayInDhaka } = await datesIn(zone);
    const beforeMidnight = Date.parse("2026-12-31T17:59:59Z");
    expect(dayInDhaka(0, beforeMidnight)).toBe("2026-12-31");
    expect(dayInDhaka(0, beforeMidnight + 1000)).toBe("2027-01-01");
    expect(dayInDhaka(180, beforeMidnight)).toBe("2027-06-29");
  });

  it("say when the next answer comes", async () => {
    const { formatUntil } = await datesIn("Asia/Dhaka");
    const now = Date.parse("2027-01-10T06:00:00Z");
    const minutes = (count: number) => formatUntil(new Date(now + count * 60_000).toISOString(), now);
    expect([-1, 0, 1.5, 24 * 60 - 2, 24 * 60, 48 * 60].map(minutes)).toEqual(["in a moment", "in a moment", "in 2 minutes", "in 24 hours", "tomorrow", "in 2 days"]);
  });
});

describe("the end of a week or a month", () => {
  // Midnight between Sunday and Monday in Dhaka.
  const end = "2027-01-03T18:00:00.000Z";
  it.each([
    ["Asia/Dhaka", "Sunday 3 January, 23:59 in Dhaka"],
    ["Europe/Dublin", "Sunday 3 January, 23:59 in Dhaka (17:59 where you are)"],
    ["America/New_York", "Sunday 3 January, 23:59 in Dhaka (12:59 where you are)"],
    ["Asia/Tokyo", "Sunday 3 January, 23:59 in Dhaka (Monday 4 January, 02:59 where you are)"],
    // Another zone with the same clock needs no second time.
    ["Asia/Thimphu", "Sunday 3 January, 23:59 in Dhaka"],
  ])("says in %s whose time it is", async (zone, text) => {
    const { formatEnd } = await datesIn(zone);
    expect(formatEnd(end)).toBe(text);
  });

  it("is right in summer too, when the clocks in Europe are different", async () => {
    const { formatEnd } = await datesIn("Europe/Dublin");
    expect(formatEnd("2027-07-04T18:00:00.000Z")).toBe("Sunday 4 July, 23:59 in Dhaka (18:59 where you are)");
  });
});
