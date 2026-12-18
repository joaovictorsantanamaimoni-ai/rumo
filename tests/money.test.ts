import { describe, expect, it } from "vitest";
import { computeTotals, formatBRL, parseAmountInput, reaisToCents } from "../src/lib/money";

describe("balance and aggregation", () => {
  it("computes net balance and savings rate without hardcoded caps", () => {
    const totals = computeTotals([
      { type: "income", amountCents: 620000 },
      { type: "expense", amountCents: 372000 },
      { type: "income", amountCents: 100000 },
    ]);
    expect(totals.incomeCents).toBe(720000);
    expect(totals.expenseCents).toBe(372000);
    expect(totals.netCents).toBe(348000);
    expect(totals.savingsRate).toBeCloseTo(348000 / 720000);
  });

  it("returns a null savings rate when there is no income", () => {
    expect(computeTotals([{ type: "expense", amountCents: 1000 }]).savingsRate).toBeNull();
  });

  it("parses Brazilian amounts and formats BRL", () => {
    expect(parseAmountInput("1.234,56")).toBe(1234.56);
    expect(reaisToCents(10.1)).toBe(1010);
    expect(formatBRL(123456)).toContain("1.234,56");
  });
});
