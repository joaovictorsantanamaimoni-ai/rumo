import { jsonError, jsonOk, assertSafeMutation, clientIp, readJson } from "@/lib/http";
import { firstZodError, registerSchema } from "@/lib/validation";
import { consumeRateLimit } from "@/lib/rate-limit";
import { hashPassword } from "@/lib/password";
import { withTransaction } from "@/lib/db";
import { seedDefaultCategories } from "@/lib/finance";
import { createSession } from "@/lib/session";

export async function POST(request: Request) {
  const csrf = assertSafeMutation(request);
  if (csrf) return csrf;

  const allowed = await consumeRateLimit(`register:${clientIp(request)}`, 8, 60 * 60 * 1000);
  if (!allowed) return jsonError("Muitas tentativas. Tente novamente mais tarde.", 429);

  const parsed = registerSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);

  const { name, email, password } = parsed.data;
  const passwordHash = await hashPassword(password);
  const userId = crypto.randomUUID();

  try {
    await withTransaction(async (query) => {
      await query(
        `insert into users (id, name, email, password_hash) values ($1, $2, $3, $4)`,
        [userId, name, email, passwordHash],
      );
      await seedDefaultCategories(userId, query);
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.toLowerCase().includes("unique") || message.includes("users_email")) {
      return jsonError("Este e-mail já está cadastrado.", 409);
    }
    return jsonError("Não foi possível criar a conta.", 500);
  }

  await createSession(userId);
  return jsonOk({ user: { id: userId, name, email } }, 201);
}
