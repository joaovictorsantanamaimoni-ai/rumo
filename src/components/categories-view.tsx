"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { currentYearMonth } from "@/lib/dates";
import { formatBRL, parseAmountInput } from "@/lib/money";
import { budgetWriteSchema, categoryWriteSchema } from "@/lib/validation";
import { Button, ConfirmDialog, EmptyState, Field, Modal, Skeleton } from "./ui";
import { useApp } from "./providers";

type Category = { id: string; name: string; kind: "income" | "expense" | "both"; color: string };
type Budget = {
  id: string;
  category_id: string;
  category_name: string;
  category_color: string;
  limit_cents: number;
  spent_cents: number;
};

const KIND_LABEL = { income: "Entrada", expense: "Saída", both: "Ambos" };

export function CategoriesView() {
  const { toast } = useApp();
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [yearMonth, setYearMonth] = useState(currentYearMonth());
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState({ name: "", kind: "expense" as Category["kind"], color: "#0f6e6b" });
  const [budgetForm, setBudgetForm] = useState({ categoryId: "", limit: "" });
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const [cats, buds] = await Promise.all([
      api<{ categories: Category[] }>("/api/categories"),
      api<{ budgets: Budget[] }>(`/api/budgets?yearMonth=${yearMonth}`),
    ]);
    setCategories(cats.categories);
    setBudgets(buds.budgets);
    if (!budgetForm.categoryId && cats.categories[0]) {
      setBudgetForm((current) => ({ ...current, categoryId: cats.categories[0].id }));
    }
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [cats, buds] = await Promise.all([
          api<{ categories: Category[] }>("/api/categories"),
          api<{ budgets: Budget[] }>(`/api/budgets?yearMonth=${yearMonth}`),
        ]);
        if (!cancelled) {
          setCategories(cats.categories);
          setBudgets(buds.budgets);
          setBudgetForm((current) =>
            current.categoryId || !cats.categories[0]
              ? current
              : { ...current, categoryId: cats.categories[0].id },
          );
        }
      } catch (error) {
        if (!cancelled) {
          toast(error instanceof Error ? error.message : "Falha ao carregar categorias.", "error");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [yearMonth, toast]);

  async function saveCategory(event: FormEvent) {
    event.preventDefault();
    const parsed = categoryWriteSchema.safeParse(form);
    if (!parsed.success) {
      toast(parsed.error.issues[0]?.message ?? "Dados inválidos", "error");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api(`/api/categories/${editing.id}`, { method: "PATCH", body: JSON.stringify(parsed.data) });
        toast("Categoria atualizada.");
      } else {
        await api("/api/categories", { method: "POST", body: JSON.stringify(parsed.data) });
        toast("Categoria criada.");
      }
      setOpen(false);
      await load();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Não foi possível salvar.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function saveBudget(event: FormEvent) {
    event.preventDefault();
    const parsed = budgetWriteSchema.safeParse({
      categoryId: budgetForm.categoryId,
      yearMonth,
      limit: parseAmountInput(budgetForm.limit),
    });
    if (!parsed.success) {
      toast(parsed.error.issues[0]?.message ?? "Dados inválidos", "error");
      return;
    }
    try {
      await api("/api/budgets", { method: "POST", body: JSON.stringify(parsed.data) });
      toast("Orçamento salvo.");
      setBudgetForm((current) => ({ ...current, limit: "" }));
      await load();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Não foi possível salvar o orçamento.", "error");
    }
  }

  async function removeCategory() {
    if (!deleting) return;
    try {
      await api(`/api/categories/${deleting.id}`, { method: "DELETE" });
      toast("Categoria excluída.");
      setDeleting(null);
      await load();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Não foi possível excluir.", "error");
    }
  }

  return (
    <div className="flex flex-col gap-8 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-medium">Categorias</h1>
          <p className="text-sm text-muted-foreground">Organize lançamentos e defina limites mensais.</p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setEditing(null);
            setForm({ name: "", kind: "expense", color: "#0f6e6b" });
            setOpen(true);
          }}
        >
          Nova categoria
        </Button>
      </div>

      {!categories ? (
        <Skeleton className="h-48" />
      ) : categories.length === 0 ? (
        <EmptyState title="Sem categorias" text="Crie uma categoria para começar." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {categories.map((category) => (
            <li key={category.id} className="flex items-center justify-between rounded-xl border bg-card p-4 shadow">
              <div className="flex items-center gap-3">
                <span className="h-4 w-4 rounded-full" style={{ background: category.color }} />
                <div>
                  <strong>{category.name}</strong>
                  <p className="text-sm text-muted-foreground">{KIND_LABEL[category.kind]}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setEditing(category);
                    setForm({ name: category.name, kind: category.kind, color: category.color });
                    setOpen(true);
                  }}
                >
                  Editar
                </Button>
                <Button type="button" variant="ghost" onClick={() => setDeleting(category)}>
                  Excluir
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <section className="space-y-4 rounded-xl border bg-card p-5 shadow">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-2xl">Orçamentos do mês</h2>
          <Field label="Mês">
            <input type="month" value={yearMonth} onChange={(e) => setYearMonth(e.target.value)} />
          </Field>
        </div>
        <form className="grid gap-3 md:grid-cols-[1fr_1fr_auto]" onSubmit={saveBudget}>
          <Field label="Categoria">
            <select
              value={budgetForm.categoryId}
              onChange={(e) => setBudgetForm({ ...budgetForm, categoryId: e.target.value })}
            >
              {(categories ?? []).map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Limite">
            <input
              value={budgetForm.limit}
              onChange={(e) => setBudgetForm({ ...budgetForm, limit: e.target.value })}
              placeholder="0,00"
            />
          </Field>
          <Button type="submit" className="self-end">Salvar limite</Button>
        </form>
        {budgets.length === 0 ? (
          <p className="text-muted-foreground">Nenhum limite definido para este mês.</p>
        ) : (
          <ul className="space-y-3">
            {budgets.map((budget) => {
              const ratio = Math.min(100, (budget.spent_cents / budget.limit_cents) * 100);
              return (
                <li key={budget.id}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{budget.category_name}</span>
                    <span>
                      {formatBRL(budget.spent_cents)} / {formatBRL(budget.limit_cents)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-muted">
                    <div
                      className="h-2 rounded-full"
                      style={{
                        width: `${ratio}%`,
                        background: ratio >= 100 ? "#dc2626" : budget.category_color,
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Modal title={editing ? "Editar categoria" : "Nova categoria"} open={open} onClose={() => setOpen(false)}>
        <form className="space-y-3" onSubmit={saveCategory}>
          <Field label="Nome">
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </Field>
          <Field label="Tipo">
            <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as Category["kind"] })}>
              <option value="expense">Saída</option>
              <option value="income">Entrada</option>
              <option value="both">Ambos</option>
            </select>
          </Field>
          <Field label="Cor">
            <input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Excluir categoria"
        message={`Excluir "${deleting?.name ?? ""}"? Categorias com lançamentos não podem ser removidas.`}
        onCancel={() => setDeleting(null)}
        onConfirm={removeCategory}
      />
    </div>
  );
}
