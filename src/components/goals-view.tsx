"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatDateBR } from "@/lib/dates";
import { formatBRL, parseAmountInput } from "@/lib/money";
import { goalWriteSchema } from "@/lib/validation";
import { Button, ConfirmDialog, EmptyState, Field, Modal, Skeleton } from "./ui";
import { useApp } from "./providers";

type Goal = {
  id: string;
  name: string;
  targetCents: number;
  currentCents: number;
  deadline: string | null;
};

export function GoalsView() {
  const { toast } = useApp();
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [form, setForm] = useState({ name: "", target: "", current: "", deadline: "" });
  const [deleting, setDeleting] = useState<Goal | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const result = await api<{ goals: Goal[] }>("/api/goals");
    setGoals(result.goals);
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const result = await api<{ goals: Goal[] }>("/api/goals");
        if (!cancelled) setGoals(result.goals);
      } catch (error) {
        if (!cancelled) {
          toast(error instanceof Error ? error.message : "Falha ao carregar metas.", "error");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [toast]);

  async function onSave(event: FormEvent) {
    event.preventDefault();
    const parsed = goalWriteSchema.safeParse({
      name: form.name,
      target: parseAmountInput(form.target),
      current: parseAmountInput(form.current || "0") ?? 0,
      deadline: form.deadline || null,
    });
    if (!parsed.success) {
      toast(parsed.error.issues[0]?.message ?? "Dados inválidos", "error");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api(`/api/goals/${editing.id}`, { method: "PATCH", body: JSON.stringify(parsed.data) });
        toast("Meta atualizada.");
      } else {
        await api("/api/goals", { method: "POST", body: JSON.stringify(parsed.data) });
        toast("Meta criada.");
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
    try {
      await api(`/api/goals/${deleting.id}`, { method: "DELETE" });
      toast("Meta excluída.");
      setDeleting(null);
      await load();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Não foi possível excluir.", "error");
    }
  }

  return (
    <div className="flex flex-col gap-8 p-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-medium">Metas</h1>
          <p className="text-sm text-muted-foreground">Acompanhe o progresso das suas reservas.</p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setEditing(null);
            setForm({ name: "", target: "", current: "0", deadline: "" });
            setOpen(true);
          }}
        >
          Nova meta
        </Button>
      </div>

      {!goals ? (
        <Skeleton className="h-48" />
      ) : goals.length === 0 ? (
        <EmptyState title="Nenhuma meta ainda" text="Crie uma meta de economia para acompanhar o progresso." />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {goals.map((goal) => {
            const ratio = Math.min(100, (goal.currentCents / goal.targetCents) * 100);
            return (
              <li key={goal.id} className="rounded-xl border bg-card p-5 shadow">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-2xl">{goal.name}</h2>
                    <p className="text-sm text-muted-foreground">
                      {goal.deadline ? `Prazo: ${formatDateBR(goal.deadline)}` : "Sem prazo"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setEditing(goal);
                        setForm({
                          name: goal.name,
                          target: (goal.targetCents / 100).toFixed(2).replace(".", ","),
                          current: (goal.currentCents / 100).toFixed(2).replace(".", ","),
                          deadline: goal.deadline ?? "",
                        });
                        setOpen(true);
                      }}
                    >
                      Editar
                    </Button>
                    <Button type="button" variant="ghost" onClick={() => setDeleting(goal)}>
                      Excluir
                    </Button>
                  </div>
                </div>
                <p className="mb-2">
                  {formatBRL(goal.currentCents)} de {formatBRL(goal.targetCents)}
                </p>
                <div className="h-2 rounded-full bg-muted">
                  <div className="h-2 rounded-full bg-primary" style={{ width: `${ratio}%` }} />
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{ratio.toFixed(0)}% concluído</p>
              </li>
            );
          })}
        </ul>
      )}

      <Modal title={editing ? "Editar meta" : "Nova meta"} open={open} onClose={() => setOpen(false)}>
        <form className="space-y-3" onSubmit={onSave}>
          <Field label="Nome">
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </Field>
          <Field label="Valor alvo">
            <input value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} required />
          </Field>
          <Field label="Valor atual">
            <input value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} />
          </Field>
          <Field label="Prazo">
            <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Excluir meta"
        message={`Tem certeza que deseja excluir "${deleting?.name ?? ""}"?`}
        onCancel={() => setDeleting(null)}
        onConfirm={onDelete}
      />
    </div>
  );
}
