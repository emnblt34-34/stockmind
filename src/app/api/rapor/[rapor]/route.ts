import type { NextRequest } from "next/server";
import { getAdminAccess } from "@/lib/auth/access";
import { AccessDenied } from "@/lib/db/admin-transaction";
import { formatTime } from "@/lib/reports/columns";
import { isReportName, reports } from "@/lib/reports/data";

export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
/** Plain text, so that it is readable even when the browser opens it. */
const refuse = (status: number, message: string) =>
  new Response(message, {
    status,
    headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" },
  });
const forbidden = () => refuse(403, "Bu hesabın rapor alma yetkisi yok.");
const unavailable = () =>
  refuse(503, "Rapor hazırlanamadı. Biraz sonra yeniden deneyin.");

/**
 * GET /api/rapor/{urunler|hareketler|analiz} with the filters of that page.
 * The permission is checked here and again in every database transaction.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ rapor: string }> },
) {
  const access = await getAdminAccess();
  if (!access.ok)
    return access.reason === "oturum"
      ? refuse(401, "Oturumunuz kapalı. Rapor almak için yeniden giriş yapın.")
      : access.reason === "yetki"
        ? forbidden()
        : unavailable();
  const { rapor } = await params;
  if (!isReportName(rapor)) return refuse(404, "Böyle bir rapor yok.");

  const query = request.nextUrl.searchParams;
  const raw = Object.fromEntries(
    [...query.keys()].map((key) => [key, query.getAll(key)]),
  );
  try {
    const report = await reports[rapor](access.token, raw);
    if (!report.ok) return refuse(report.status, report.message);
    const now = formatTime(new Date()).slice(0, 16).replace(/[ :]/g, "-");
    return new Response(report.csv, {
      headers: {
        ...headers,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="stockmind-${rapor}-${now}.csv"`,
        "X-Row-Count": String(report.rows),
      },
    });
  } catch (error) {
    if (error instanceof AccessDenied) return forbidden();
    // Only the code: a database message could repeat stored text.
    console.error("Rapor hazırlanamadı.", (error as { code?: string }).code);
    return unavailable();
  }
}
