import Link from "next/link";
import { CirclePlus, MoveDown, MoveUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function PublicOverview() {
  return (
    <div className="mx-auto w-full pt-20 lg:w-[1040px]">
      <div className="flex flex-col gap-8 p-4">
        <section className="flex items-center justify-between">
          <p className="text-xl font-medium">Visão Geral</p>
          <Button asChild variant="outline">
            <Link href="/cadastro">
              Registrar <CirclePlus />
            </Link>
          </Button>
        </section>
        <section className="grid grid-cols-1 gap-2 lg:grid-cols-2">
          <Card>
            <CardContent className="flex h-[290px] items-end justify-center gap-6 px-6 pb-8">
              {["Pix", "Dinheiro", "Crédito", "Débito", "Boleto"].map((label) => (
                <div key={label} className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
                  <div className="h-24 w-6 rounded-sm bg-muted" />
                  {label}
                </div>
              ))}
            </CardContent>
          </Card>
          <div className="flex flex-col justify-around rounded-xl border bg-card text-card-foreground shadow md:flex-row">
            <Card className="flex flex-col items-center border-none shadow-none">
              <CardHeader className="items-center">
                <CardTitle className="flex items-center gap-2">
                  <MoveUp className="h-4 w-4 text-green-600" /> Entrada
                </CardTitle>
                <CardDescription>Finanças de Entrada</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex h-[200px] w-[200px] items-center justify-center rounded-full border-[18px] border-muted text-2xl font-bold">
                  R$ 0,00
                </div>
              </CardContent>
            </Card>
            <Card className="flex flex-col items-center border-none shadow-none">
              <CardHeader className="items-center">
                <CardTitle className="flex items-center gap-2">
                  <MoveDown className="h-4 w-4 text-red-600" /> Saída
                </CardTitle>
                <CardDescription>Finanças de Saída</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex h-[200px] w-[200px] items-center justify-center rounded-full border-[18px] border-muted text-2xl font-bold">
                  R$ 0,00
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
        <p className="text-center text-lg">
          Entre na sua conta para ver o painel, ou crie uma conta para começar.
        </p>
      </div>
    </div>
  );
}
