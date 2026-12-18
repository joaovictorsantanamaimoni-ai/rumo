import { jsonError, jsonOk, assertSafeMutation, readJson } from "@/lib/http";
import { requireApiUser, isUser } from "@/lib/auth";
import { listCategories } from "@/lib/finance";
import { categoryWriteSchema, firstZodError } from "@/lib/validation";
import { sql } from "@/lib/db";

export async function GET(request: Request) {
  const user = await requireApiUser(request);
  if (!isUser(user)) return user;
  const categories = await listCategories(user.id);
  return jsonOk({ categories });
}

export async function POST(request: Request) {
  const csrf = assertSafeMutation(request);
  if (csrf) return csrf;
  const user = await requireApiUser(request);
  if (!isUser(user)) return user;

  const parsed = categoryWriteSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);

  const id = crypto.randomUUID();
  try {
    await sql(
      `insert into categories (id, user_id, name, kind, color) values ($1, $2, $3, $4, $5)`,
      [id, user.id, parsed.data.name, parsed.data.kind, parsed.data.color],
    );
  } catch {
    return jsonError("Já existe uma categoria com este nome.", 409);
  }
  return jsonOk({ category: { id, ...parsed.data } }, 201);
}
