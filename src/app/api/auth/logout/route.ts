import { jsonOk, assertSafeMutation } from "@/lib/http";
import { destroySession } from "@/lib/session";

export async function POST(request: Request) {
  const csrf = assertSafeMutation(request);
  if (csrf) return csrf;
  await destroySession();
  return jsonOk({ ok: true });
}
