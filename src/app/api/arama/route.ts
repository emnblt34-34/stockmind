import type { NextRequest } from "next/server";
import { getAdminAccess } from "@/lib/auth/access";
import { listProducts } from "@/lib/products/data";
import { parseProductFilter } from "@/lib/products/filter";

export const dynamic = "force-dynamic";

const answer = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });

/** The first products for the search box; the same search as the list. */
export async function GET(request: NextRequest) {
  const access = await getAdminAccess();
  if (!access.ok)
    return answer([], { oturum: 401, yetki: 403, hizmet: 503 }[access.reason]);
  const { filter, errors } = parseProductFilter(
    { ara: request.nextUrl.searchParams.get("ara") ?? "" },
    [],
  );
  if (errors.ara || !filter.search) return answer([], 400);
  try {
    const { products } = await listProducts(access.token, filter, 1, 6);
    return answer(
      products.map(({ id, name, sku, currentStock }) => ({
        id,
        name,
        sku,
        stock: currentStock,
      })),
    );
  } catch {
    return answer([], 503);
  }
}
