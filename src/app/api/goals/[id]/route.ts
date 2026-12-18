import { jsonError, jsonOk, assertSafeMutation, readJson } from "@/lib/http";
import { requireApiUser, isUser } from "@/lib/auth";
import { getGoal } from "@/lib/finance";
import { amountToCents, firstZodError, goalWriteSchema } from "@/lib/validation";
import { sql } from "@/lib/db";
import { GOAL_DELETE_SQL, GOAL_UPDATE_SQL } from "@/lib/scope";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const csrf = assertSafeMutation(request);
  if (csrf) return csrf;
  const user = await requireApiUser(request);
  if (!isUser(user)) return user;
  const { id } = await params;

  const existing = await getGoal(user.id, id);
  if (!existing) return jsonError("Meta não encontrada.", 404);

  const parsed = goalWriteSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);

  const updated = await sql(GOAL_UPDATE_SQL, [
    id,
    user.id,
    parsed.data.name,
    amountToCents(parsed.data.target),
    amountToCents(parsed.data.current ?? 0),
    parsed.data.deadline || null,
  ]);
  if (!updated[0]) return jsonError("Meta não encontrada.", 404);
  return jsonOk({ ok: true });
}

export async function DELETE(request: Request, { params }: Params) {
  const csrf = assertSafeMutation(request);
  if (csrf) return csrf;
  const user = await requireApiUser(request);
  if (!isUser(user)) return user;
  const { id } = await params;
  const deleted = await sql(GOAL_DELETE_SQL, [id, user.id]);
  if (!deleted[0]) return jsonError("Meta não encontrada.", 404);
  return jsonOk({ ok: true });
}
