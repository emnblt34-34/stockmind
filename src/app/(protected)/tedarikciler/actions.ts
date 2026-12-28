"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminForForm } from "@/lib/auth/access";
import { AccessDenied } from "@/lib/db/admin-transaction";
import { isUuid } from "@/lib/products/input";
import {
  createSupplier,
  deleteSupplier,
  updateSupplier,
} from "@/lib/suppliers/data";
import {
  parseSupplier,
  type SupplierErrors,
  type SupplierField,
  supplierFields,
} from "@/lib/suppliers/input";

export type SupplierState = {
  ok: boolean;
  message: string;
  errors: SupplierErrors;
  values: Record<SupplierField, string> | null;
};

const MISSING = "Tedarikçi bulunamadı. Listeye dönüp yeniden açın.";
const UNKNOWN =
  "İşlemin sonucu doğrulanamadı. Tedarikçi listesini yenileyip kontrol edin.";
const refresh = () => revalidatePath("/", "layout");

export async function saveSupplier(
  _previous: SupplierState,
  form: FormData,
): Promise<SupplierState> {
  const access = await requireAdminForForm();
  const text = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value : "";
  };
  const id = text("id");
  const raw = Object.fromEntries(
    supplierFields.map((field) => [field, text(field)]),
  ) as Record<SupplierField, string>;
  const fail = (
    message: string,
    errors: SupplierErrors = {},
  ): SupplierState => ({
    ok: false,
    message,
    errors,
    values: Object.fromEntries(
      supplierFields.map((field) => [field, raw[field].slice(0, 600)]),
    ) as Record<SupplierField, string>,
  });
  if (!access) return fail(UNKNOWN);
  if (id && !isUuid(id)) return fail(MISSING);
  const parsed = parseSupplier(raw);
  if (!parsed.ok)
    return fail(
      "Tedarikçi kaydedilmedi. İşaretli alanları düzeltin.",
      parsed.errors,
    );
  try {
    if (!id) await createSupplier(access.token, parsed.supplier);
    else if (!(await updateSupplier(access.token, id, parsed.supplier)))
      return fail(MISSING);
  } catch (error) {
    if (error instanceof AccessDenied) redirect("/giris?durum=yetki");
    if ((error as { code?: string }).code === "23505")
      return fail("Tedarikçi kaydedilmedi. İşaretli alanları düzeltin.", {
        name: "Bu adla bir tedarikçi zaten var.",
      });
    return fail(UNKNOWN);
  }
  refresh();
  redirect(`/tedarikciler?sonuc=${id ? "kaydedildi" : "eklendi"}`);
}

export async function removeSupplier(
  _previous: { message: string },
  form: FormData,
): Promise<{ message: string }> {
  const access = await requireAdminForForm();
  if (!access) return { message: UNKNOWN };
  const id = form.get("id");
  if (typeof id !== "string" || !isUuid(id)) return { message: MISSING };
  try {
    if (!(await deleteSupplier(access.token, id))) return { message: MISSING };
  } catch (error) {
    if (error instanceof AccessDenied) redirect("/giris?durum=yetki");
    if ((error as { code?: string }).code === "23503")
      return {
        message:
          "Tedarikçi silinmedi. Ona bağlı ürün veya sipariş var; kayıtların anlamı bozulmasın diye korunur.",
      };
    return { message: UNKNOWN };
  }
  refresh();
  redirect("/tedarikciler?sonuc=silindi");
}
