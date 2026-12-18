import "server-only";
import { createHmac, randomBytes, timingSafeEqual, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "./db";
import { SESSION_COOKIE, SESSION_TTL_MS } from "./constants";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function sign(token: string, secret: string): string {
  return createHmac("sha256", secret).update(token).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

async function getSessionSecret(): Promise<string> {
  const existing = await sql<{ value: string }>(
    "select value from app_secrets where name = $1",
    ["session_hmac"],
  );
  if (existing[0]?.value) return existing[0].value;

  const value = randomBytes(32).toString("hex");
  await sql(
    `insert into app_secrets (name, value) values ($1, $2)
     on conflict (name) do nothing`,
    ["session_hmac", value],
  );
  const stored = await sql<{ value: string }>(
    "select value from app_secrets where name = $1",
    ["session_hmac"],
  );
  if (!stored[0]?.value) {
    throw new Error("Não foi possível iniciar a sessão");
  }
  return stored[0].value;
}

function cookieSecure(): boolean {
  return process.env.NODE_ENV === "production" || Boolean(process.env.CURSOR_APP_ID);
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const secret = await getSessionSecret();
  const expires = new Date(Date.now() + SESSION_TTL_MS);
  await sql(
    `insert into sessions (id, user_id, token_hash, expires_at)
     values ($1, $2, $3, $4)`,
    [crypto.randomUUID(), userId, hashToken(token), expires.toISOString()],
  );
  const store = await cookies();
  store.set(SESSION_COOKIE, `${token}.${sign(token, secret)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/",
    expires,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (raw) {
    const token = raw.split(".")[0];
    if (token) {
      await sql("delete from sessions where token_hash = $1", [hashToken(token)]);
    }
  }
  store.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/",
    expires: new Date(0),
  });
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const [token, signature] = raw.split(".");
  if (!token || !signature) return null;

  const secret = await getSessionSecret();
  const expected = sign(token, secret);
  if (!safeEqual(signature, expected)) return null;

  const rows = await sql<{
    id: string;
    name: string;
    email: string;
    expires_at: Date | string;
  }>(
    `select u.id, u.name, u.email, s.expires_at
     from sessions s
     join users u on u.id = s.user_id
     where s.token_hash = $1`,
    [hashToken(token)],
  );
  const row = rows[0];
  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await sql("delete from sessions where token_hash = $1", [hashToken(token)]);
    return null;
  }
  return { id: row.id, name: row.name, email: row.email };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new Error("UNAUTHENTICATED");
  }
  return user;
}

export async function getSessionUserFromRequest(
  request: Request,
): Promise<SessionUser | null> {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  if (!match) return null;
  const raw = decodeURIComponent(match.slice(SESSION_COOKIE.length + 1));
  const [token, signature] = raw.split(".");
  if (!token || !signature) return null;
  const secret = await getSessionSecret();
  if (!safeEqual(signature, sign(token, secret))) return null;
  const rows = await sql<{
    id: string;
    name: string;
    email: string;
    expires_at: Date | string;
  }>(
    `select u.id, u.name, u.email, s.expires_at
     from sessions s
     join users u on u.id = s.user_id
     where s.token_hash = $1`,
    [hashToken(token)],
  );
  const row = rows[0];
  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) return null;
  return { id: row.id, name: row.name, email: row.email };
}
