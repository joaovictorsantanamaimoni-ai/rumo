"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CircleUser } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { useApp } from "@/components/providers";

const LINKS = [
  { href: "/painel", label: "Visão Geral" },
  { href: "/lancamentos", label: "Lançamentos" },
  { href: "/categorias", label: "Categorias" },
  { href: "/metas", label: "Metas" },
];

export function SiteNavbar({ name }: { name?: string }) {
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
    <nav className="fixed z-50 flex w-full items-center justify-between border-b bg-background/80 p-4 backdrop-blur-md">
      <Link href={name ? "/painel" : "/"} className="text-2xl">
        Rumo
      </Link>
      <div className="flex items-center gap-2">
        {name ? (
          <>
            <div className="hidden items-center gap-1 md:flex">
              {LINKS.map((link) => (
                <Button
                  key={link.href}
                  asChild
                  variant={pathname === link.href ? "secondary" : "ghost"}
                  size="sm"
                >
                  <Link href={link.href}>{link.label}</Link>
                </Button>
              ))}
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <CircleUser /> {name}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Minha conta</DropdownMenuLabel>
                {LINKS.map((link) => (
                  <DropdownMenuItem key={link.href} onClick={() => router.push(link.href)}>
                    {link.label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem onClick={logout}>Sair</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        ) : (
          <Link href="/entrar">Login</Link>
        )}
        <ThemeToggle />
      </div>
    </nav>
  );
}
