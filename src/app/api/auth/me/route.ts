import { jsonError, jsonOk } from "@/lib/http";
import { requireApiUser, isUser } from "@/lib/auth";

export async function GET(request: Request) {
  const user = await requireApiUser(request);
  if (!isUser(user)) return user;
  return jsonOk({ user });
}

export async function POST() {
  return jsonError("Método não permitido", 405);
}
