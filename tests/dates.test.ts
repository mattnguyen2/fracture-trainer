import { afterEach, describe, expect, it } from "vitest";
import { easternDay } from "@/lib/dates";
import { currentStreak, updateStreak } from "@/lib/scheduler";

const at = (iso: string) => easternDay(new Date(iso));
const TZ = process.env.TZ;

afterEach(() => {
  if (TZ === undefined) delete process.env.TZ;
  else process.env.TZ = TZ;
});

describe("easternDay", () => {
  it.each([
    ["winter, EST", "2026-12-30T04:59:59.999Z", "2026-12-29", "2026-12-30T05:00:00Z", "2026-12-30"],
    ["summer, EDT", "2026-07-05T03:59:59.999Z", "2026-07-04", "2026-07-05T04:00:00Z", "2026-07-05"],
    ["into the 23-hour day", "2027-03-14T04:59:59Z", "2027-03-13", "2027-03-14T05:00:00Z", "2027-03-14"],
    ["out of the 23-hour day", "2027-03-15T03:59:59Z", "2027-03-14", "2027-03-15T04:00:00Z", "2027-03-15"],
    ["into the 25-hour day", "2026-11-01T03:59:59Z", "2026-10-31", "2026-11-01T04:00:00Z", "2026-11-01"],
    ["out of the 25-hour day", "2026-11-02T04:59:59Z", "2026-11-01", "2026-11-02T05:00:00Z", "2026-11-02"],
    ["new year", "2027-01-01T04:59:59Z", "2026-12-31", "2027-01-01T05:00:00Z", "2027-01-01"],
  ])("turns over at midnight Eastern: %s", (_, before, dayBefore, after, dayAfter) => {
    expect([at(before), at(after)]).toEqual([dayBefore, dayAfter]);
  });

  it.each(["Pacific/Honolulu", "America/Los_Angeles", "America/New_York", "UTC", "Asia/Tokyo", "Pacific/Kiritimati"])(
    "is the same day on a device in %s",
    (tz) => {
      process.env.TZ = tz;
      expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(tz);
      expect([at("2026-12-30T04:59:59Z"), at("2026-12-30T05:00:00Z")]).toEqual(["2026-12-29", "2026-12-30"]);
    },
  );

  it("counts Eastern days for the streak, not 24-hour gaps", () => {
    // 11:59 pm and 12:01 am Eastern: two minutes, two days.
    const s = updateStreak(updateStreak({ count: 0, lastDay: null }, at("2026-12-30T04:59:00Z")), at("2026-12-30T05:01:00Z"));
    expect(s.count).toBe(2);
    // 12:01 am one day to 11:59 pm the next, almost 48 hours: still alive. Two minutes later it is gone.
    expect(currentStreak(s, at("2027-01-01T04:59:00Z"))).toBe(2);
    expect(currentStreak(s, at("2027-01-01T05:01:00Z"))).toBe(0);
  });
});
