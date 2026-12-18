"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Home } from "lucide-react";
import { api } from "@/lib/api";
import { loginSchema, registerSchema } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordField, ThemeToggle } from "@/components/ui";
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
    <section className="flex min-h-screen flex-col items-center justify-center px-4 font-sans">
      <div className="flex w-full max-w-sm items-center justify-between">
        <Link href="/" aria-label="Voltar ao início">
          <Home />
        </Link>
        <ThemeToggle />
      </div>
      <Card className="mt-12 w-full max-w-sm rounded-2xl">
        <CardHeader>
          <CardTitle className="text-center text-2xl">
            {mode === "register" ? "Registro" : "Entrar"}
          </CardTitle>
          <CardDescription className="text-center">
            {mode === "register"
              ? "Crie uma conta gratuitamente"
              : "Acesse sua conta para continuar"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="mb-4 flex flex-col rounded border border-red-400 bg-red-100 px-4 py-3 text-red-700">
              <strong className="font-bold">Erro!</strong>
              <span>{error}</span>
            </div>
          ) : null}
          <form onSubmit={onSubmit}>
            {mode === "register" ? (
              <div className="py-2">
                <Label className="text-lg" htmlFor="name">
                  Nome
                </Label>
                <Input id="name" name="name" placeholder="Seu nome" autoComplete="name" required />
              </div>
            ) : null}
            <div className="py-2">
              <Label className="text-lg" htmlFor="email">
                E-mail
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="voce@email.com"
                autoComplete="email"
                required
              />
            </div>
            <div className="py-2">
              <PasswordField
                label="Senha"
                name="password"
                placeholder="sua senha"
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                required
              />
            </div>
            <div className="flex flex-col gap-4 py-4">
              <Button disabled={busy} className="w-full">
                {busy ? "Aguarde..." : mode === "register" ? "Criar nova conta" : "Login"}
              </Button>
              {mode === "register" ? (
                <Link className="text-center" href="/entrar">
                  Já tenho uma conta
                </Link>
              ) : (
                <div className="flex justify-between">
                  <Link className="text-sm" href="/cadastro">
                    Criar uma nova conta
                  </Link>
                  <Link className="text-sm" href="/">
                    Voltar ao início
                  </Link>
                </div>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </section>
  );
}
