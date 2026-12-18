import "server-only";
import { jsonError } from "./http";
import { getSessionUserFromRequest, type SessionUser } from "./session";

export async function requireApiUser(
  request: Request,
): Promise<SessionUser | ReturnType<typeof jsonError>> {
  const user = await getSessionUserFromRequest(request);
  if (!user) return jsonError("Não autenticado", 401);
  return user;
}

export function isUser(
  value: SessionUser | ReturnType<typeof jsonError>,
): value is SessionUser {
  return "id" in value;
}
