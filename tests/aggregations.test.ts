import { describe, expect, it } from "vitest";
import { aggregateByMonth } from "../src/lib/aggregations";

describe("monthly aggregation", () => {
  it("aggregates numeric monthly totals and separates income from expenses", () => {
    const points = aggregateByMonth(
      [
        {
          type: "income",
          amountCents: 150000,
          occurredOn: "2026-11-02",
          categoryId: "1",
          categoryName: "Salário",
          categoryColor: "#000",
          paymentMethod: "transfer",
        },
        {
          type: "expense",
          amountCents: 2590,
          occurredOn: "2026-11-20",
          categoryId: "2",
          categoryName: "Alimentação",
          categoryColor: "#000",
          paymentMethod: "pix",
        },
        {
          type: "expense",
          amountCents: 1000,
          occurredOn: "2026-12-01",
          categoryId: "2",
          categoryName: "Alimentação",
          categoryColor: "#000",
          paymentMethod: "cash",
        },
      ],
      ["2026-11", "2026-12"],
    );

    expect(points[0]).toMatchObject({ month: "2026-11", income: 1500, expense: 25.9 });
    expect(points[1]).toMatchObject({ month: "2026-12", income: 0, expense: 10 });
  });
});
