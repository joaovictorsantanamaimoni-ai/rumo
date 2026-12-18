"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Flag, LayoutDashboard, List, Tags, LogOut } from "lucide-react";
import { api } from "@/lib/api";
import { ThemeToggle } from "./ui";
import { useApp } from "./providers";

const NAV = [
  { href: "/painel", label: "Painel", icon: LayoutDashboard },
  { href: "/lancamentos", label: "Lançamentos", icon: List },
  { href: "/categorias", label: "Categorias", icon: Tags },
  { href: "/metas", label: "Metas", icon: Flag },
];

export function AppShell({
  name,
  children,
}: {
  name: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useApp();

  async function logout() {
    try {
      await api("/api/auth/logout", { method: "POST" });
      toast("Sessão encerrada.");
      router.push("/");
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Não foi possível sair.", "error");
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col lg:flex-row">
      <aside className="border-b border-[var(--line)] p-4 lg:w-64 lg:border-r lg:border-b-0">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/painel" className="display text-3xl">
            Rumo
          </Link>
          <ThemeToggle />
        </div>
        <p className="mb-4 text-sm text-[var(--ink-soft)]">Olá, {name}</p>
        <nav className="flex gap-2 overflow-x-auto lg:flex-col">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`btn ${active ? "btn-primary" : "btn-ghost"} justify-start`}
              >
                <Icon size={16} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <button type="button" className="btn btn-ghost mt-4 w-full justify-start" onClick={logout}>
          <LogOut size={16} />
          Sair
        </button>
      </aside>
      <main className="flex-1 p-4 sm:p-6">{children}</main>
    </div>
  );
}
