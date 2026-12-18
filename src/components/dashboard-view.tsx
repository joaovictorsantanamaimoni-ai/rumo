"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/lib/api";
import { currentYearMonth, monthBounds } from "@/lib/dates";
import { formatBRL, formatSavingsRate } from "@/lib/money";
import { PAYMENT_LABELS, type PaymentMethod } from "@/lib/constants";
import { EmptyState, Skeleton } from "./ui";

type DashboardData = {
  start: string;
  end: string;
  totals: {
    incomeCents: number;
    expenseCents: number;
    netCents: number;
    savingsRate: number | null;
  };
  monthly: Array<{ month: string; label: string; income: number; expense: number }>;
  byCategory: Array<{ key: string; name: string; color?: string; amountCents: number }>;
  byPaymentMethod: Array<{ key: string; name: string; amountCents: number }>;
};

export function DashboardView() {
  const initial = monthBounds(currentYearMonth());
  const [start, setStart] = useState(initial.start);
  const [end, setEnd] = useState(initial.end);
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    api<DashboardData>(`/api/dashboard?start=${start}&end=${end}`)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Falha ao carregar o painel.");
      });
    return () => {
      cancelled = true;
    };
  }, [start, end]);

  const maxCategory = useMemo(
    () => Math.max(1, ...(data?.byCategory.map((item) => item.amountCents) ?? [1])),
    [data],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl">Painel</h1>
          <p className="text-[var(--ink-soft)]">Resumo do período selecionado.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <label className="field">
            <span>De</span>
            <input type="date" value={start} onChange={(event) => setStart(event.target.value)} />
          </label>
          <label className="field">
            <span>Até</span>
            <input type="date" value={end} onChange={(event) => setEnd(event.target.value)} />
          </label>
        </div>
      </div>

      {error ? <p className="text-[var(--expense)]">{error}</p> : null}

      {!data ? (
        <div className="grid gap-4 md:grid-cols-4">
          <Skeleton />
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-4">
            <SummaryCard label="Saldo líquido" value={formatBRL(data.totals.netCents)} />
            <SummaryCard label="Total de Entradas" value={formatBRL(data.totals.incomeCents)} tone="income" />
            <SummaryCard label="Total de Saídas" value={formatBRL(data.totals.expenseCents)} tone="expense" />
            <SummaryCard label="Taxa de economia" value={formatSavingsRate(data.totals.savingsRate)} />
          </div>

          <section className="card p-5">
            <h2 className="mb-4 text-2xl">Comparativo mensal</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthly}>
                  <CartesianGrid stroke="var(--line)" vertical={false} />
                  <XAxis dataKey="label" stroke="var(--ink-soft)" />
                  <YAxis stroke="var(--ink-soft)" />
                  <Tooltip
                    formatter={(value) => formatBRL(Math.round(Number(value) * 100))}
                    contentStyle={{ background: "var(--bg-elev)", borderColor: "var(--line)" }}
                  />
                  <Legend />
                  <Bar dataKey="income" name="Entradas" fill="var(--income)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" name="Saídas" fill="var(--expense)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="card p-5">
              <h2 className="mb-4 text-2xl">Saídas por categoria</h2>
              {data.byCategory.length === 0 ? (
                <EmptyState title="Sem saídas" text="Não há gastos neste período." />
              ) : (
                <ul className="space-y-3">
                  {data.byCategory.map((item) => (
                    <li key={item.key}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span>{item.name}</span>
                        <strong>{formatBRL(item.amountCents)}</strong>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--bg-muted)]">
                        <div
                          className="h-2 rounded-full"
                          style={{
                            width: `${(item.amountCents / maxCategory) * 100}%`,
                            background: item.color || "var(--accent)",
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="card p-5">
              <h2 className="mb-4 text-2xl">Por forma de pagamento</h2>
              {data.byPaymentMethod.length === 0 ? (
                <EmptyState title="Sem movimentos" text="Não há lançamentos neste período." />
              ) : (
                <ul className="space-y-3">
                  {data.byPaymentMethod.map((item) => (
                    <li key={item.key} className="flex items-center justify-between rounded-2xl bg-[var(--bg)] px-4 py-3">
                      <span>{PAYMENT_LABELS[item.key as PaymentMethod] ?? item.name}</span>
                      <strong>{formatBRL(item.amountCents)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "income" | "expense";
}) {
  return (
    <article className="card p-5">
      <p className="mb-2 text-sm text-[var(--ink-soft)]">{label}</p>
      <p className={`display text-3xl ${tone ?? ""}`}>{value}</p>
    </article>
  );
}
