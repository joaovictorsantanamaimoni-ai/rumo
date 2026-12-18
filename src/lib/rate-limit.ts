import "server-only";
import { sql } from "./db";

export async function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<boolean> {
  const now = new Date();
  const rows = await sql<{ count: number; window_start: Date | string }>(
    "select count, window_start from auth_rate_limits where key = $1",
    [key],
  );
  const current = rows[0];
  if (!current) {
    await sql(
      `insert into auth_rate_limits (key, count, window_start)
       values ($1, 1, $2)
       on conflict (key) do update set count = 1, window_start = excluded.window_start`,
      [key, now.toISOString()],
    );
    return true;
  }

  const started = new Date(current.window_start).getTime();
  if (now.getTime() - started > windowMs) {
    await sql(
      "update auth_rate_limits set count = 1, window_start = $2 where key = $1",
      [key, now.toISOString()],
    );
    return true;
  }

  if (current.count >= limit) return false;

  await sql("update auth_rate_limits set count = count + 1 where key = $1", [key]);
  return true;
}
