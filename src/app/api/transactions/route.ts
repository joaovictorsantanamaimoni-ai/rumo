import { jsonError, jsonOk, assertSafeMutation, readJson } from "@/lib/http";
import { requireApiUser, isUser } from "@/lib/auth";
import { getCategory, listTransactions } from "@/lib/finance";
import {
  amountToCents,
  firstZodError,
  transactionQuerySchema,
  transactionWriteSchema,
} from "@/lib/validation";
import { sql } from "@/lib/db";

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
    page: url.searchParams.get("page") || undefined,
    pageSize: url.searchParams.get("pageSize") || undefined,
  });
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);
  if (parsed.data.start && parsed.data.end && parsed.data.start > parsed.data.end) {
    return jsonError("A data inicial deve ser anterior à data final.", 400);
  }

  const result = await listTransactions(user.id, parsed.data);
  return jsonOk(result);
}

export async function POST(request: Request) {
  const csrf = assertSafeMutation(request);
  if (csrf) return csrf;
  const user = await requireApiUser(request);
  if (!isUser(user)) return user;

  const parsed = transactionWriteSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);

  const category = await getCategory(user.id, parsed.data.categoryId);
  if (!category) return jsonError("Categoria inválida.", 400);

  const id = crypto.randomUUID();
  await sql(
    `insert into transactions (
      id, user_id, category_id, description, amount_cents, type, payment_method, occurred_on, notes
    ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      id,
      user.id,
      parsed.data.categoryId,
      parsed.data.description,
      amountToCents(parsed.data.amount),
      parsed.data.type,
      parsed.data.paymentMethod,
      parsed.data.occurredOn,
      parsed.data.notes || null,
    ],
  );
  return jsonOk({ id }, 201);
}
