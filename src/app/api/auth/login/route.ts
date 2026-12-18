import { jsonError, jsonOk, assertSafeMutation, clientIp, readJson } from "@/lib/http";
import { firstZodError, loginSchema } from "@/lib/validation";
import { consumeRateLimit } from "@/lib/rate-limit";
import { sql } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createSession } from "@/lib/session";

export async function POST(request: Request) {
  const csrf = assertSafeMutation(request);
  if (csrf) return csrf;

  const parsed = loginSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);

  const ip = clientIp(request);
  const allowed = await consumeRateLimit(
    `login:${ip}:${parsed.data.email}`,
    10,
    15 * 60 * 1000,
  );
  if (!allowed) return jsonError("Muitas tentativas. Tente novamente mais tarde.", 429);

  const rows = await sql<{ id: string; name: string; email: string; password_hash: string }>(
    "select id, name, email, password_hash from users where email = $1",
    [parsed.data.email],
  );
  const user = rows[0];
  const dummyHash = "$2b$12$I45nEqMf69Ey1kZI92vlMOOyJovLeOBuVbWMK8uqaVFRU7Bfzt/Oa";
  const valid = await verifyPassword(parsed.data.password, user?.password_hash ?? dummyHash);
  if (!user || !valid) {
    return jsonError("E-mail ou senha inválidos.", 401);
  }

  await createSession(user.id);
  return jsonOk({ user: { id: user.id, name: user.name, email: user.email } });
}
