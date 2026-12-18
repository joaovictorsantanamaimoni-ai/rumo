"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { api } from "@/lib/api";
import { loginSchema, registerSchema } from "@/lib/validation";
import { Button, Field, PasswordField, ThemeToggle } from "./ui";
import { useApp } from "./providers";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const payload =
      mode === "register"
        ? {
            name: String(form.get("name") ?? ""),
            email: String(form.get("email") ?? ""),
            password: String(form.get("password") ?? ""),
          }
        : {
            email: String(form.get("email") ?? ""),
            password: String(form.get("password") ?? ""),
          };

    const parsed =
      mode === "register" ? registerSchema.safeParse(payload) : loginSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dados inválidos");
      return;
    }

    setBusy(true);
    try {
      await api(mode === "register" ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      toast(mode === "register" ? "Conta criada com sucesso." : "Bem-vindo de volta.");
      router.push("/painel");
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Não foi possível continuar.";
      setError(message);
      toast(message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-6 flex items-center justify-between">
        <Link href="/" className="display text-3xl">
          Rumo
        </Link>
        <ThemeToggle />
      </div>
      <form className="card space-y-4 p-6" onSubmit={onSubmit}>
        <h1 className="text-3xl">{mode === "register" ? "Criar conta" : "Entrar"}</h1>
        <p className="text-[var(--ink-soft)]">
          {mode === "register"
            ? "Crie sua conta para começar a organizar o mês."
            : "Acesse seus lançamentos, orçamentos e metas."}
        </p>
        {mode === "register" ? (
          <Field label="Nome">
            <input name="name" autoComplete="name" required minLength={2} />
          </Field>
        ) : null}
        <Field label="E-mail">
          <input name="email" type="email" autoComplete="email" required />
        </Field>
        <PasswordField
          label="Senha"
          name="password"
          autoComplete={mode === "register" ? "new-password" : "current-password"}
          required
          minLength={mode === "register" ? 8 : 1}
        />
        {error ? <p className="text-sm text-[var(--expense)]">{error}</p> : null}
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Aguarde..." : mode === "register" ? "Criar conta" : "Entrar"}
        </Button>
        <p className="text-sm text-[var(--ink-soft)]">
          {mode === "register" ? (
            <>
              Já tem conta? <Link href="/entrar">Entrar</Link>
            </>
          ) : (
            <>
              Ainda não tem conta? <Link href="/cadastro">Criar conta</Link>
            </>
          )}
        </p>
      </form>
    </main>
  );
}
