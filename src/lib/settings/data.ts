import "server-only";
import { withAdminTransaction } from "@/lib/db/admin-transaction";

export type Business = {
  name: string;
  phone: string | null;
  address: string | null;
};

export function readBusiness(token: string) {
  return withAdminTransaction(token, async (client) => {
    const { rows } = await client.query<Business>(
      "select name, phone, address from public.business_settings",
    );
    return rows[0];
  });
}

export function saveBusiness(token: string, business: Business) {
  return withAdminTransaction(token, async (client) => {
    await client.query(
      "update public.business_settings set name = $1, phone = $2, address = $3",
      [business.name, business.phone, business.address],
    );
  });
}
