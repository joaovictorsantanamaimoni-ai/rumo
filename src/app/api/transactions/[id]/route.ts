import { jsonError, jsonOk, assertSafeMutation, readJson } from "@/lib/http";
import { requireApiUser, isUser } from "@/lib/auth";
import { getCategory, getTransaction } from "@/lib/finance";
import {
  amountToCents,
  firstZodError,
  transactionUpdateSchema,
} from "@/lib/validation";
import { sql } from "@/lib/db";
import { TRANSACTION_DELETE_SQL, TRANSACTION_UPDATE_SQL } from "@/lib/scope";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const user = await requireApiUser(request);
  if (!isUser(user)) return user;
  const { id } = await params;
  const transaction = await getTransaction(user.id, id);
  if (!transaction) return jsonError("Lançamento não encontrado.", 404);
  return jsonOk({ transaction });
}

export async function PATCH(request: Request, { params }: Params) {
  const csrf = assertSafeMutation(request);
  if (csrf) return csrf;
  const user = await requireApiUser(request);
  if (!isUser(user)) return user;
  const { id } = await params;

  const existing = await getTransaction(user.id, id);
  if (!existing) return jsonError("Lançamento não encontrado.", 404);

  const parsed = transactionUpdateSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);

  const category = await getCategory(user.id, parsed.data.categoryId);
  if (!category) return jsonError("Categoria inválida.", 400);

  const updated = await sql(TRANSACTION_UPDATE_SQL, [
    id,
    user.id,
    parsed.data.description,
    amountToCents(parsed.data.amount),
    parsed.data.type,
    parsed.data.paymentMethod,
    parsed.data.categoryId,
    parsed.data.occurredOn,
    parsed.data.notes || null,
  ]);
  if (!updated[0]) return jsonError("Lançamento não encontrado.", 404);
  return jsonOk({ ok: true });
}

export async function DELETE(request: Request, { params }: Params) {
  const csrf = assertSafeMutation(request);
  if (csrf) return csrf;
  const user = await requireApiUser(request);
  if (!isUser(user)) return user;
  const { id } = await params;
  const deleted = await sql(TRANSACTION_DELETE_SQL, [id, user.id]);
  if (!deleted[0]) return jsonError("Lançamento não encontrado.", 404);
  return jsonOk({ ok: true });
}
