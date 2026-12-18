"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import {
  PAYMENT_LABELS,
  PAYMENT_METHODS,
  TYPE_LABELS,
  TRANSACTION_TYPES,
  type PaymentMethod,
  type TransactionType,
} from "@/lib/constants";
import { formatDateBR, todayInSaoPaulo } from "@/lib/dates";
import { formatBRL, parseAmountInput } from "@/lib/money";
import { transactionWriteSchema } from "@/lib/validation";
import { Button, ConfirmDialog, EmptyState, Field, Modal, Skeleton } from "./ui";
import { useApp } from "./providers";

type Category = { id: string; name: string; kind: string; color: string };
type Transaction = {
  id: string;
  description: string;
  amountCents: number;
  type: TransactionType;
  paymentMethod: PaymentMethod;
  categoryId: string;
  occurredOn: string;
  notes: string | null;
  categoryName: string;
};

type ListResponse = {
  items: Transaction[];
  total: number;
  page: number;
  pageSize: number;
  totals: { incomeCents: number; expenseCents: number; netCents: number };
};

const emptyForm = {
  description: "",
  amount: "",
  type: "expense" as TransactionType,
  paymentMethod: "pix" as PaymentMethod,
  categoryId: "",
  occurredOn: todayInSaoPaulo(),
  notes: "",
};

export function TransactionsView() {
  const { toast } = useApp();
  const [categories, setCategories] = useState<Category[]>([]);
  const [data, setData] = useState<ListResponse | null>(null);
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [sort, setSort] = useState("date_desc");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), pageSize: "10", sort });
    if (q) params.set("q", q);
    if (type) params.set("type", type);
    if (paymentMethod) params.set("paymentMethod", paymentMethod);
    if (categoryId) params.set("categoryId", categoryId);
    if (start) params.set("start", start);
    if (end) params.set("end", end);
    return params.toString();
  }, [q, type, paymentMethod, categoryId, start, end, sort, page]);

  async function load() {
    const [list, cats] = await Promise.all([
      api<ListResponse>(`/api/transactions?${query}`),
      api<{ categories: Category[] }>("/api/categories"),
    ]);
    setData(list);
    setCategories(cats.categories);
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [list, cats] = await Promise.all([
          api<ListResponse>(`/api/transactions?${query}`),
          api<{ categories: Category[] }>("/api/categories"),
        ]);
        if (!cancelled) {
          setData(list);
          setCategories(cats.categories);
        }
      } catch (error) {
        if (!cancelled) {
          toast(error instanceof Error ? error.message : "Falha ao carregar lançamentos.", "error");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [query, toast]);

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyForm, categoryId: categories[0]?.id ?? "", occurredOn: todayInSaoPaulo() });
    setOpen(true);
  }

  function openEdit(item: Transaction) {
    setEditing(item);
    setForm({
      description: item.description,
      amount: (item.amountCents / 100).toFixed(2).replace(".", ","),
      type: item.type,
      paymentMethod: item.paymentMethod,
      categoryId: item.categoryId,
      occurredOn: item.occurredOn,
      notes: item.notes ?? "",
    });
    setOpen(true);
  }

  async function onSave(event: FormEvent) {
    event.preventDefault();
    const amount = parseAmountInput(form.amount);
    const parsed = transactionWriteSchema.safeParse({
      description: form.description,
      amount,
      type: form.type,
      paymentMethod: form.paymentMethod,
      categoryId: form.categoryId,
      occurredOn: form.occurredOn,
      notes: form.notes,
    });
    if (!parsed.success) {
      toast(parsed.error.issues[0]?.message ?? "Dados inválidos", "error");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api(`/api/transactions/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(parsed.data),
        });
        toast("Lançamento atualizado.");
      } else {
        await api("/api/transactions", {
          method: "POST",
          body: JSON.stringify(parsed.data),
        });
        toast("Lançamento criado.");
      }
      setOpen(false);
      await load();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Não foi possível salvar.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    if (!deleting) return;
    setBusyDelete(true);
    try {
      await api(`/api/transactions/${deleting.id}`, { method: "DELETE" });
      toast("Lançamento excluído.");
      setDeleting(null);
      await load();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Não foi possível excluir.", "error");
    } finally {
      setBusyDelete(false);
    }
  }

  async function exportCsv() {
    try {
      const response = await fetch(`/api/export?${query}`);
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "Não foi possível exportar.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "rumo-lancamentos.csv";
      link.click();
      URL.revokeObjectURL(url);
      toast("Exportação concluída.");
    } catch (error) {
      toast(error instanceof Error ? error.message : "Não foi possível exportar.", "error");
    }
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="flex flex-col gap-8 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-medium">Lançamentos</h1>
          <p className="text-sm text-muted-foreground">Entradas e saídas com filtros e totais do conjunto filtrado.</p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={exportCsv}>
            Exportar CSV
          </Button>
          <Button type="button" onClick={openCreate}>
            Novo lançamento
          </Button>
        </div>
      </div>

      <div className="grid gap-3 rounded-xl border bg-card p-4 shadow md:grid-cols-3 xl:grid-cols-6">
        <Field label="Buscar">
          <input value={q} onChange={(e) => { setPage(1); setQ(e.target.value); }} placeholder="Descrição ou observação" />
        </Field>
        <Field label="Tipo">
          <select value={type} onChange={(e) => { setPage(1); setType(e.target.value); }}>
            <option value="">Todos</option>
            {TRANSACTION_TYPES.map((item) => (
              <option key={item} value={item}>{TYPE_LABELS[item]}</option>
            ))}
          </select>
        </Field>
        <Field label="Pagamento">
          <select value={paymentMethod} onChange={(e) => { setPage(1); setPaymentMethod(e.target.value); }}>
            <option value="">Todos</option>
            {PAYMENT_METHODS.map((item) => (
              <option key={item} value={item}>{PAYMENT_LABELS[item]}</option>
            ))}
          </select>
        </Field>
        <Field label="Categoria">
          <select value={categoryId} onChange={(e) => { setPage(1); setCategoryId(e.target.value); }}>
            <option value="">Todas</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </Field>
        <Field label="De">
          <input type="date" value={start} onChange={(e) => { setPage(1); setStart(e.target.value); }} />
        </Field>
        <Field label="Até">
          <input type="date" value={end} onChange={(e) => { setPage(1); setEnd(e.target.value); }} />
        </Field>
        <Field label="Ordenar">
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="date_desc">Data (mais recente)</option>
            <option value="date_asc">Data (mais antiga)</option>
            <option value="amount_desc">Valor (maior)</option>
            <option value="amount_asc">Valor (menor)</option>
            <option value="description_asc">Descrição</option>
          </select>
        </Field>
      </div>

      {!data ? (
        <Skeleton className="h-64" />
      ) : data.items.length === 0 ? (
        <EmptyState title="Nenhum lançamento" text="Crie o primeiro lançamento ou ajuste os filtros." />
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="px-4 py-3">Data</th>
                <th className="px-4 py-3">Descrição</th>
                <th className="px-4 py-3">Categoria</th>
                <th className="px-4 py-3">Pagamento</th>
                <th className="px-4 py-3">Valor</th>
                <th className="px-4 py-3">Ações</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <tr key={item.id} className="border-b">
                  <td className="px-4 py-3">{formatDateBR(item.occurredOn)}</td>
                  <td className="px-4 py-3">{item.description}</td>
                  <td className="px-4 py-3">{item.categoryName}</td>
                  <td className="px-4 py-3">{PAYMENT_LABELS[item.paymentMethod]}</td>
                  <td className={`px-4 py-3 font-semibold ${item.type === "income" ? "text-green-600" : "text-red-600"}`}>
                    {item.type === "income" ? "+" : "−"} {formatBRL(item.amountCents)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Button type="button" variant="ghost" onClick={() => openEdit(item)}>Editar</Button>
                      <Button type="button" variant="ghost" onClick={() => setDeleting(item)}>Excluir</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data ? (
        <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow sm:flex-row sm:items-center sm:justify-between">
          <p>
            {data.total} lançamentos · Entradas {formatBRL(data.totals.incomeCents)} · Saídas {formatBRL(data.totals.expenseCents)} · Saldo {formatBRL(data.totals.netCents)}
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
              Anterior
            </Button>
            <span className="self-center text-sm">Página {page} de {pages}</span>
            <Button type="button" variant="ghost" disabled={page >= pages} onClick={() => setPage((value) => value + 1)}>
              Próxima
            </Button>
          </div>
        </div>
      ) : null}

      <Modal title={editing ? "Editar lançamento" : "Novo lançamento"} open={open} onClose={() => setOpen(false)}>
        <form className="space-y-3" onSubmit={onSave}>
          <Field label="Descrição">
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          </Field>
          <Field label="Valor">
            <input value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required placeholder="0,00" />
          </Field>
          <Field label="Tipo">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as TransactionType })}>
              {TRANSACTION_TYPES.map((item) => (
                <option key={item} value={item}>{TYPE_LABELS[item]}</option>
              ))}
            </select>
          </Field>
          <Field label="Forma de pagamento">
            <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value as PaymentMethod })}>
              {PAYMENT_METHODS.map((item) => (
                <option key={item} value={item}>{PAYMENT_LABELS[item]}</option>
              ))}
            </select>
          </Field>
          <Field label="Categoria">
            <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} required>
              {categories.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Data">
            <input type="date" value={form.occurredOn} onChange={(e) => setForm({ ...form, occurredOn: e.target.value })} required />
          </Field>
          <Field label="Observações">
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={3} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Excluir lançamento"
        message={`Tem certeza que deseja excluir "${deleting?.description ?? ""}"?`}
        onCancel={() => setDeleting(null)}
        onConfirm={onDelete}
        busy={busyDelete}
      />
    </div>
  );
}
