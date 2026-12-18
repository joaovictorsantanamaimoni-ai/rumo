import { jsonError, jsonOk, assertSafeMutation, readJson } from "@/lib/http";
import { requireApiUser, isUser } from "@/lib/auth";
import { listGoals } from "@/lib/finance";
import { amountToCents, firstZodError, goalWriteSchema } from "@/lib/validation";
import { sql } from "@/lib/db";

export async function GET(request: Request) {
  const user = await requireApiUser(request);
  if (!isUser(user)) return user;
  const goals = await listGoals(user.id);
  return jsonOk({ goals });
}

export async function POST(request: Request) {
  const csrf = assertSafeMutation(request);
  if (csrf) return csrf;
  const user = await requireApiUser(request);
  if (!isUser(user)) return user;

  const parsed = goalWriteSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);

  const id = crypto.randomUUID();
  await sql(
    `insert into goals (id, user_id, name, target_cents, current_cents, deadline)
     values ($1, $2, $3, $4, $5, $6)`,
    [
      id,
      user.id,
      parsed.data.name,
      amountToCents(parsed.data.target),
      amountToCents(parsed.data.current ?? 0),
      parsed.data.deadline || null,
    ],
  );
  return jsonOk({ id }, 201);
}
