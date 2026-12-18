import { jsonError, jsonOk } from "@/lib/http";
import { requireApiUser, isUser } from "@/lib/auth";
import { getDashboard } from "@/lib/finance";
import { dashboardQuerySchema, firstZodError } from "@/lib/validation";
import { currentYearMonth, monthBounds } from "@/lib/dates";

export async function GET(request: Request) {
  const user = await requireApiUser(request);
  if (!isUser(user)) return user;
  const url = new URL(request.url);
  const parsed = dashboardQuerySchema.safeParse({
    start: url.searchParams.get("start") || undefined,
    end: url.searchParams.get("end") || undefined,
  });
  if (!parsed.success) return jsonError(firstZodError(parsed.error), 400);

  const fallback = monthBounds(currentYearMonth());
  const start = parsed.data.start ?? fallback.start;
  const end = parsed.data.end ?? fallback.end;
  if (start > end) return jsonError("A data inicial deve ser anterior à data final.", 400);

  const data = await getDashboard(user.id, start, end);
  return jsonOk({ ...data, start, end });
}
