const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatBRL(cents: number): string {
  return brl.format(cents / 100);
}

export function reaisToCents(value: number): number {
  return Math.round(value * 100);
}

export function centsToReais(cents: number): number {
  return cents / 100;
}

export function parseAmountInput(raw: string): number | null {
  const normalized = raw.trim().replace(/\s/g, "").replace(/\./g, "").replace(",", ".");
  if (!normalized) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value)) return null;
  return value;
}

export type Totals = {
  incomeCents: number;
  expenseCents: number;
  netCents: number;
  savingsRate: number | null;
};

export function computeTotals(
  rows: Array<{ type: "income" | "expense"; amountCents: number }>,
): Totals {
  let incomeCents = 0;
  let expenseCents = 0;
  for (const row of rows) {
    if (row.type === "income") incomeCents += row.amountCents;
    else expenseCents += row.amountCents;
  }
  const netCents = incomeCents - expenseCents;
  const savingsRate = incomeCents === 0 ? null : netCents / incomeCents;
  return { incomeCents, expenseCents, netCents, savingsRate };
}

export function formatSavingsRate(rate: number | null): string {
  if (rate === null) return "—";
  return new Intl.NumberFormat("pt-BR", {
    style: "percent",
    maximumFractionDigits: 1,
  }).format(rate);
}
