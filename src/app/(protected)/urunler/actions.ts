"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminForForm } from "@/lib/auth/access";
import { AccessDenied } from "@/lib/db/admin-transaction";
import {
  createProduct,
  setProductArchived,
  updateProduct,
} from "@/lib/products/data";
import {
  isUuid,
  type ProductErrors,
  type ProductField,
  parseProduct,
  productFields,
  productTexts,
} from "@/lib/products/input";

export type ProductState = {
  ok: boolean;
  message: string;
  errors: ProductErrors;
  values: Record<ProductField, string> | null;
};
export type ArchiveState = { ok: boolean; message: string };

const MISSING = "Ürün bulunamadı. Ürün listesine dönüp yeniden açın.";
// The connection may drop after commit, so do not claim nothing changed.
const UNKNOWN =
  "İşlemin sonucu doğrulanamadı. Ürün listesini yenileyip kontrol edin.";

// Product data also appears on the category page (linked product counts).
const refresh = () => revalidatePath("/urunler", "layout");

// Both actions are callable directly over HTTP: every call checks the session
// here and the permission again inside its own database transaction.
export async function saveProduct(
  _previous: ProductState,
  form: FormData,
): Promise<ProductState> {
  const access = await requireAdminForForm();
  const text = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value : "";
  };
  const id = text("id");
  const raw = Object.fromEntries(
    productFields.map((field) => [field, text(field)]),
  ) as Record<ProductField, string>;
  // Limits only what is echoed back; validation uses the full input.
  const echo = Object.fromEntries(
    productFields.map((field) => [field, raw[field].slice(0, 500)]),
  ) as Record<ProductField, string>;
  const fail = (message: string, errors: ProductErrors = {}): ProductState => ({
    ok: false,
    message,
    errors,
    values: echo,
  });

  if (!access) return fail(UNKNOWN);
  const { token } = access;
  if (id && !isUuid(id)) return fail(MISSING);
  const parsed = parseProduct(raw);
  if (!parsed.ok)
    return fail(
      "Ürün kaydedilmedi. İşaretli alanları düzeltin.",
      parsed.errors,
    );

  const { product } = parsed;
  let createdId: string;
  try {
    if (id) {
      if (!(await updateProduct(token, id, product))) return fail(MISSING);
      refresh();
      return {
        ok: true,
        message: `“${product.name}” (${product.sku}) kaydedildi.`,
        errors: {},
        values: productTexts(product),
      };
    }
    createdId = await createProduct(token, product);
  } catch (error) {
    if (error instanceof AccessDenied) redirect("/giris?durum=yetki");
    const { code, constraint } = error as {
      code?: string;
      constraint?: string;
    };
    if (constraint === "products_barcode_key")
      return fail("Ürün kaydedilmedi. İşaretli alanları düzeltin.", {
        barcode: "Bu barkod başka bir üründe kullanılıyor.",
      });
    if (constraint === "products_supplier_id_fkey") {
      refresh();
      return fail("Ürün kaydedilmedi. İşaretli alanları düzeltin.", {
        supplierId: "Seçilen tedarikçi silinmiş. Başka bir tedarikçi seçin.",
      });
    }
    if (code === "23505")
      return fail("Ürün kaydedilmedi. İşaretli alanları düzeltin.", {
        sku: `${product.sku} kodu başka bir üründe kullanılıyor. Arşivdeki ürünlerin kodu da yeniden kullanılamaz.`,
      });
    if (code === "23503") {
      refresh();
      return fail("Ürün kaydedilmedi. İşaretli alanları düzeltin.", {
        categoryId: "Seçilen kategori silinmiş. Başka bir kategori seçin.",
      });
    }
    return fail(UNKNOWN);
  }
  refresh();
  redirect(`/urunler?eklenen=${createdId}`);
}

export async function archiveProduct(
  _previous: ArchiveState,
  form: FormData,
): Promise<ArchiveState> {
  const access = await requireAdminForForm();
  if (!access) return { ok: false, message: UNKNOWN };
  const { token } = access;
  const id = form.get("id");
  const intent = form.get("intent");
  if (typeof id !== "string" || !isUuid(id))
    return { ok: false, message: MISSING };
  if (intent !== "archive" && intent !== "restore")
    return { ok: false, message: "Geçersiz işlem." };
  try {
    const found = await setProductArchived(token, id, intent === "archive");
    refresh();
    if (!found) return { ok: false, message: MISSING };
    return {
      ok: true,
      message:
        intent === "archive"
          ? "Ürün arşivlendi. Stok miktarı ve geçmiş hareketleri korundu."
          : "Ürün arşivden çıkarıldı ve yeniden etkin.",
    };
  } catch (error) {
    if (error instanceof AccessDenied) redirect("/giris?durum=yetki");
    return { ok: false, message: UNKNOWN };
  }
}
