import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/connection";
import { isValidMonth } from "@/lib/dates";
import { exportTransactions } from "@/lib/import-export";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  const monthParam = new URL(request.url).searchParams.get("month");
  const month = isValidMonth(monthParam) ? monthParam : undefined;
  const csv = exportTransactions(getDb(), user.id, month);
  const filename = `ledger-${month ?? "all"}.csv`;

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
