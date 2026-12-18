import { jsonError } from "@/lib/http";
import { requireApiUser, isUser } from "@/lib/auth";
import { listTransactionsForExport } from "@/lib/finance";
import { firstZodError, transactionQuerySchema } from "@/lib/validation";
import { toCsv } from "@/lib/csv";
import { formatDateBR } from "@/lib/dates";
import { PAYMENT_LABELS, TYPE_LABELS } from "@/lib/constants";
import { centsToReais } from "@/lib/money";

export async function GET(request: Request) {
  const user = await requireApiUser(request);
  if (!isUser(user)) return user;

  const url = new URL(request.url);
  const parsed = transactionQuerySchema.safeParse({
    q: url.searchParams.get("q") ?? "",
    type: url.searchParams.get("type") || undefined,
    paymentMethod: url.searchParams.get("paymentMethod") || undefined,
    categoryId: url.searchParams.get("categoryId") || undefined,
    start: url.searchParams.get("start") || undefined,
    end: url.searchParams.get("end") || undefined,
    sort: url.searchParams.get("sort") || undefined,
    page: 1,
    pageSize: 10,
  });
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);

  const rows = await listTransactionsForExport(user.id, parsed.data);
  const csv = toCsv(
    ["Data", "Descrição", "Tipo", "Valor", "Categoria", "Forma de pagamento", "Observações"],
    rows.map((row) => [
      formatDateBR(row.occurredOn),
      row.description,
      TYPE_LABELS[row.type],
      centsToReais(row.amountCents).toFixed(2).replace(".", ","),
      row.categoryName,
      PAYMENT_LABELS[row.paymentMethod],
      row.notes ?? "",
    ]),
  );

  return new Response(csv, {
    status: 200,
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="rumo-lancamentos.csv"',
      "cache-control": "private, no-store",
    },
  });
}
