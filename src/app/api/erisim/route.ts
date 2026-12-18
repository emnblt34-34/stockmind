import { NextResponse } from "next/server";
import { getAdminAccess } from "@/lib/auth/access";
import { AccessDenied, withAdminTransaction } from "@/lib/db/admin-transaction";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };

async function checkAccess(write: boolean) {
  const access = await getAdminAccess();
  if (!access.ok)
    return NextResponse.json(
      { error: "Erişim doğrulanamadı." },
      {
        status:
          access.reason === "hizmet"
            ? 503
            : access.reason === "yetki"
              ? 403
              : 401,
        headers,
      },
    );
  // D4 exposes no category/product/stock mutations, even to the admin.
  if (write)
    return NextResponse.json(
      { error: "Bu işlem henüz kullanıma açık değil." },
      { status: 405, headers },
    );
  try {
    const counts = await withAdminTransaction(access.token, async (client) => {
      const { rows } = await client.query<{ products: number }>(
        "select count(*)::integer as products from public.products",
      );
      return rows[0];
    });
    return NextResponse.json({ authorized: true, counts }, { headers });
  } catch (error) {
    return NextResponse.json(
      { error: "Erişim doğrulanamadı." },
      {
        status: error instanceof AccessDenied ? 403 : 503,
        headers,
      },
    );
  }
}

export async function GET() {
  return checkAccess(false);
}
export async function POST() {
  return checkAccess(true);
}
