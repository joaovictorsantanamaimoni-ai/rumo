import { jsonError, jsonOk, assertSafeMutation, readJson } from "@/lib/http";
import { requireApiUser, isUser } from "@/lib/auth";
import { getCategory, listBudgets } from "@/lib/finance";
import { amountToCents, budgetWriteSchema, firstZodError } from "@/lib/validation";
import { currentYearMonth } from "@/lib/dates";
import { sql } from "@/lib/db";

export async function GET(request: Request) {
  const user = await requireApiUser(request);
  if (!isUser(user)) return user;
  const url = new URL(request.url);
  const yearMonth = url.searchParams.get("yearMonth") || currentYearMonth();
  if (!/^\d{4}-\d{2}$/.test(yearMonth)) return jsonError("Mês inválido.", 400);
  const budgets = await listBudgets(user.id, yearMonth);
  return jsonOk({ budgets, yearMonth });
}

export async function POST(request: Request) {
  const csrf = assertSafeMutation(request);
  if (csrf) return csrf;
  const user = await requireApiUser(request);
  if (!isUser(user)) return user;

  const parsed = budgetWriteSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);

  const category = await getCategory(user.id, parsed.data.categoryId);
  if (!category) return jsonError("Categoria inválida.", 400);

  const id = crypto.randomUUID();
  await sql(
    `insert into budgets (id, user_id, category_id, year_month, limit_cents)
     values ($1, $2, $3, $4, $5)
     on conflict (user_id, category_id, year_month)
     do update set limit_cents = excluded.limit_cents`,
    [
      id,
      user.id,
      parsed.data.categoryId,
      parsed.data.yearMonth,
      amountToCents(parsed.data.limit),
    ],
  );
  return jsonOk({ ok: true }, 201);
}

export async function DELETE(request: Request) {
  const csrf = assertSafeMutation(request);
  if (csrf) return csrf;
  const user = await requireApiUser(request);
  if (!isUser(user)) return user;
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) return jsonError("Orçamento inválido.", 400);
  const deleted = await sql(
    "delete from budgets where id = $1 and user_id = $2 returning id",
    [id, user.id],
  );
  if (!deleted[0]) return jsonError("Orçamento não encontrado.", 404);
  return jsonOk({ ok: true });
}
