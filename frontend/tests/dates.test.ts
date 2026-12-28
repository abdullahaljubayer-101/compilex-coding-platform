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
