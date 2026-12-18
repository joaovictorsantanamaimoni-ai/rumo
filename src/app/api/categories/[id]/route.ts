import { jsonError, jsonOk, assertSafeMutation, readJson } from "@/lib/http";
import { requireApiUser, isUser } from "@/lib/auth";
import { getCategory } from "@/lib/finance";
import { categoryWriteSchema, firstZodError } from "@/lib/validation";
import { sql } from "@/lib/db";
import { CATEGORY_DELETE_SQL, CATEGORY_UPDATE_SQL } from "@/lib/scope";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const csrf = assertSafeMutation(request);
  if (csrf) return csrf;
  const user = await requireApiUser(request);
  if (!isUser(user)) return user;
  const { id } = await params;

  const existing = await getCategory(user.id, id);
  if (!existing) return jsonError("Categoria não encontrada.", 404);

  const parsed = categoryWriteSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);

  try {
    const updated = await sql(CATEGORY_UPDATE_SQL, [
      id,
      user.id,
      parsed.data.name,
      parsed.data.kind,
      parsed.data.color,
    ]);
    if (!updated[0]) return jsonError("Categoria não encontrada.", 404);
  } catch {
    return jsonError("Já existe uma categoria com este nome.", 409);
  }
  return jsonOk({ category: { id, ...parsed.data } });
}

export async function DELETE(request: Request, { params }: Params) {
  const csrf = assertSafeMutation(request);
  if (csrf) return csrf;
  const user = await requireApiUser(request);
  if (!isUser(user)) return user;
  const { id } = await params;

  const used = await sql<{ count: number }>(
    "select count(*)::int as count from transactions where category_id = $1 and user_id = $2",
    [id, user.id],
  );
  if (Number(used[0]?.count ?? 0) > 0) {
    return jsonError("Não é possível excluir uma categoria com lançamentos.", 409);
  }

  const deleted = await sql(CATEGORY_DELETE_SQL, [id, user.id]);
  if (!deleted[0]) return jsonError("Categoria não encontrada.", 404);
  return jsonOk({ ok: true });
}
