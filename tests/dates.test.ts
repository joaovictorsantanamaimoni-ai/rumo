import { describe, expect, it } from "vitest";
import {
  endOfDayIso,
  isDateInInclusiveRange,
  isIsoDate,
  monthBounds,
  startOfDayIso,
} from "../src/lib/dates";

describe("inclusive date range filtering", () => {
  it("includes the full start and end days", () => {
    expect(isDateInInclusiveRange("2026-12-01", "2026-12-01", "2026-12-31")).toBe(true);
    expect(isDateInInclusiveRange("2026-12-31", "2026-12-01", "2026-12-31")).toBe(true);
    expect(isDateInInclusiveRange("2026-11-30", "2026-12-01", "2026-12-31")).toBe(false);
    expect(isDateInInclusiveRange("2027-01-01", "2026-12-01", "2026-12-31")).toBe(false);
  });

  it("covers the end day up to 23:59:59.999", () => {
    expect(startOfDayIso("2026-12-31")).toBe("2026-12-31T00:00:00.000");
    expect(endOfDayIso("2026-12-31")).toBe("2026-12-31T23:59:59.999");
  });

  it("validates calendar dates and month bounds", () => {
    expect(isIsoDate("2026-02-29")).toBe(false);
    expect(isIsoDate("2024-02-29")).toBe(true);
    expect(monthBounds("2026-02")).toEqual({ start: "2026-02-01", end: "2026-02-28" });
  });
});
