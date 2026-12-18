import { lastNYearMonths, monthLabel } from "./dates";
import type { PaymentMethod, TransactionType } from "./constants";

export type AggregateRow = {
  type: TransactionType;
  amountCents: number;
  occurredOn: string;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  paymentMethod: PaymentMethod;
};

export type MonthlyPoint = {
  month: string;
  label: string;
  income: number;
  expense: number;
};

export type NamedTotal = {
  key: string;
  name: string;
  color?: string;
  amountCents: number;
};

export function aggregateByMonth(
  rows: AggregateRow[],
  months = lastNYearMonths(12),
): MonthlyPoint[] {
  const map = new Map(months.map((month) => [month, { income: 0, expense: 0 }]));
  for (const row of rows) {
    const month = row.occurredOn.slice(0, 7);
    const bucket = map.get(month);
    if (!bucket) continue;
    if (row.type === "income") bucket.income += row.amountCents / 100;
    else bucket.expense += row.amountCents / 100;
  }
  return months.map((month) => {
    const bucket = map.get(month) ?? { income: 0, expense: 0 };
    return {
      month,
      label: monthLabel(month),
      income: Number(bucket.income.toFixed(2)),
      expense: Number(bucket.expense.toFixed(2)),
    };
  });
}

export function aggregateByCategory(rows: AggregateRow[]): NamedTotal[] {
  const map = new Map<string, NamedTotal>();
  for (const row of rows) {
    if (row.type !== "expense") continue;
    const current = map.get(row.categoryId) ?? {
      key: row.categoryId,
      name: row.categoryName,
      color: row.categoryColor,
      amountCents: 0,
    };
    current.amountCents += row.amountCents;
    map.set(row.categoryId, current);
  }
  return [...map.values()].sort((a, b) => b.amountCents - a.amountCents);
}

export function aggregateByPaymentMethod(rows: AggregateRow[]): NamedTotal[] {
  const map = new Map<string, NamedTotal>();
  for (const row of rows) {
    const current = map.get(row.paymentMethod) ?? {
      key: row.paymentMethod,
      name: row.paymentMethod,
      amountCents: 0,
    };
    current.amountCents += row.amountCents;
    map.set(row.paymentMethod, current);
  }
  return [...map.values()].sort((a, b) => b.amountCents - a.amountCents);
}
