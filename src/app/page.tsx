import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { ThemeToggle } from "@/components/ui";

export default async function HomePage() {
  const user = await getSessionUser();
  if (user) redirect("/painel");

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-6">
      <header className="flex items-center justify-between">
        <p className="display text-3xl">Rumo</p>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/entrar" className="btn btn-ghost">
            Entrar
          </Link>
        </div>
      </header>

      <section className="grid flex-1 items-center gap-10 py-16 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="mb-4 text-sm tracking-[0.2em] text-[var(--accent)] uppercase">Finanças pessoais</p>
          <h1 className="display mb-5 max-w-xl text-5xl leading-tight sm:text-6xl">
            Seu dinheiro, com direção.
          </h1>
          <p className="mb-8 max-w-lg text-lg text-[var(--ink-soft)]">
            Registre entradas e saídas, acompanhe o mês e avance nas suas metas.
            Cada conta é isolada: só você vê os seus lançamentos.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/cadastro" className="btn btn-primary">
              Criar conta
            </Link>
            <Link href="/entrar" className="btn btn-ghost">
              Já tenho conta
            </Link>
          </div>
        </div>
        <div className="card p-6">
          <p className="mb-4 text-sm text-[var(--ink-soft)]">Neste mês</p>
          <div className="grid gap-3">
            <PreviewRow label="Saldo líquido" value="R$ 2.480,00" />
            <PreviewRow label="Entradas" value="R$ 6.200,00" tone="income" />
            <PreviewRow label="Saídas" value="R$ 3.720,00" tone="expense" />
            <PreviewRow label="Taxa de economia" value="40%" />
          </div>
        </div>
      </section>
    </main>
  );
}

function PreviewRow({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "income" | "expense";
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-[var(--bg)] px-4 py-3">
      <span className="text-[var(--ink-soft)]">{label}</span>
      <strong className={tone}>{value}</strong>
    </div>
  );
}
