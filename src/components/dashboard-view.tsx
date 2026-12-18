"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarGrid,
  PolarRadiusAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Label as ChartLabel,
} from "recharts";
import { CirclePlus, MoveDown, MoveUp } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { currentYearMonth, monthBounds } from "@/lib/dates";
import { formatBRL, formatSavingsRate } from "@/lib/money";
import { PAYMENT_LABELS, type PaymentMethod } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

  const scale = Math.max(data?.totals.incomeCents ?? 0, data?.totals.expenseCents ?? 0, 1);

  return (
    <div className="flex flex-col gap-8 p-4">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Label className="text-xl">Visão Geral</Label>
        <div className="flex flex-wrap items-end gap-2">
          <div className="grid gap-1">
            <Label htmlFor="start">De</Label>
            <Input id="start" type="date" value={start} onChange={(event) => setStart(event.target.value)} />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="end">Até</Label>
            <Input id="end" type="date" value={end} onChange={(event) => setEnd(event.target.value)} />
          </div>
          <Button asChild variant="outline">
            <Link href="/lancamentos">
              Registrar <CirclePlus />
            </Link>
          </Button>
        </div>
      </section>

      {error ? <p className="text-destructive">{error}</p> : null}

      {!data ? (
        <div className="grid gap-4 md:grid-cols-4">
          <Skeleton />
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      ) : (
        <>
          <div className="grid gap-2 md:grid-cols-4">
            <SummaryCard label="Saldo líquido" value={formatBRL(data.totals.netCents)} />
            <SummaryCard label="Total de Entradas" value={formatBRL(data.totals.incomeCents)} />
            <SummaryCard label="Total de Saídas" value={formatBRL(data.totals.expenseCents)} />
            <SummaryCard label="Taxa de economia" value={formatSavingsRate(data.totals.savingsRate)} />
          </div>

          <section className="grid grid-cols-1 gap-2 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Comparativo mensal</CardTitle>
                <CardDescription>Entradas e saídas agregadas por mês</CardDescription>
              </CardHeader>
              <CardContent className="h-[290px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthly}>
                    <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} />
                    <Tooltip formatter={(value) => formatBRL(Math.round(Number(value) * 100))} />
                    <Legend />
                    <Bar dataKey="income" name="Entradas" fill="#16a34a" radius={4} />
                    <Bar dataKey="expense" name="Saídas" fill="#dc2626" radius={4} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <div className="flex flex-col justify-around rounded-xl border bg-card text-card-foreground shadow md:flex-row">
              <RadialTotal
                title="Entrada"
                description="Finanças de Entrada"
                cents={data.totals.incomeCents}
                scale={scale}
                fill="#16a34a"
                icon={<MoveUp className="h-4 w-4 text-green-600" />}
              />
              <RadialTotal
                title="Saída"
                description="Finanças de Saída"
                cents={data.totals.expenseCents}
                scale={scale}
                fill="#dc2626"
                icon={<MoveDown className="h-4 w-4 text-red-600" />}
              />
            </div>
          </section>

          <div className="grid gap-2 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Saídas por categoria</CardTitle>
              </CardHeader>
              <CardContent>
                {data.byCategory.length === 0 ? (
                  <EmptyState title="Sem saídas" text="Não há gastos neste período." />
                ) : (
                  <ul className="space-y-3">
                    {data.byCategory.map((item) => (
                      <li key={item.key} className="flex items-center justify-between text-sm">
                        <span>{item.name}</span>
                        <strong>{formatBRL(item.amountCents)}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Por forma de pagamento</CardTitle>
              </CardHeader>
              <CardContent>
                {data.byPaymentMethod.length === 0 ? (
                  <EmptyState title="Sem movimentos" text="Não há lançamentos neste período." />
                ) : (
                  <ul className="space-y-3">
                    {data.byPaymentMethod.map((item) => (
                      <li key={item.key} className="flex items-center justify-between text-sm">
                        <span>{PAYMENT_LABELS[item.key as PaymentMethod] ?? item.name}</span>
                        <strong>{formatBRL(item.amountCents)}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl">{value}</CardTitle>
      </CardHeader>
    </Card>
  );
}

function RadialTotal({
  title,
  description,
  cents,
  scale,
  fill,
  icon,
}: {
  title: string;
  description: string;
  cents: number;
  scale: number;
  fill: string;
  icon: ReactNode;
}) {
  const angle = Math.min((cents / scale) * 360, 360);
  return (
    <Card className="flex flex-1 flex-col items-center border-none shadow-none">
      <CardHeader className="items-center">
        <CardTitle className="flex items-center gap-2">
          {icon} {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <RadialBarChart
          width={220}
          height={220}
          data={[{ value: cents / 100, fill }]}
          startAngle={90}
          endAngle={90 + angle}
          innerRadius={74}
          outerRadius={96}
        >
          <PolarGrid
            gridType="circle"
            radialLines={false}
            stroke="none"
            className="first:fill-muted last:fill-background"
            polarRadius={[86, 74]}
          />
          <RadialBar dataKey="value" cornerRadius={10} background fill={fill} />
          <PolarRadiusAxis tick={false} tickLine={false} axisLine={false}>
            <ChartLabel
              content={({ viewBox }) => {
                if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                  return (
                    <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                      <tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground text-base font-bold">
                        {formatBRL(cents)}
                      </tspan>
                    </text>
                  );
                }
                return null;
              }}
            />
          </PolarRadiusAxis>
        </RadialBarChart>
      </CardContent>
    </Card>
  );
}
