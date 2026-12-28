"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminForForm } from "@/lib/auth/access";
import {
  createCategory,
  deleteCategory,
  renameCategory,
} from "@/lib/categories/data";
import { normalizeCategoryName } from "@/lib/categories/name";
import { AccessDenied } from "@/lib/db/admin-transaction";

export type CategoryState = {
  ok: boolean;
  message: string;
  intent: string;
  id: string;
  value: string;
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const MISSING = "Kategori bulunamadı. Başka bir pencerede silinmiş olabilir.";
// The connection may drop after commit, so do not claim nothing changed.
const UNKNOWN =
  "İşlemin sonucu doğrulanamadı. Sayfayı yenileyip listeyi kontrol edin.";

// Callable directly over HTTP: every call checks the session here and the
// permission again inside its own database transaction.
export async function changeCategory(
  _previous: CategoryState,
  form: FormData,
): Promise<CategoryState> {
  const access = await requireAdminForForm();
  const text = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value : "";
  };
  const intent = text("intent");
  const id = text("id");
  const value = text("name").slice(0, 200);
  const reply = (ok: boolean, message: string): CategoryState => ({
    ok,
    message,
    intent,
    id,
    value: ok ? "" : value,
  });

  if (!access) return reply(false, UNKNOWN);
  const { token } = access;
  if (intent !== "create" && !UUID.test(id)) return reply(false, MISSING);
  try {
    if (intent === "delete") {
      const deleted = await deleteCategory(token, id);
      revalidatePath("/urunler/kategoriler");
      return deleted ? reply(true, "Kategori silindi.") : reply(false, MISSING);
    }
    if (intent !== "create" && intent !== "rename")
      return reply(false, "Geçersiz işlem.");
    const result = normalizeCategoryName(form.get("name"));
    if (!result.ok) return reply(false, result.message);
    if (intent === "create") {
      await createCategory(token, result.name);
      revalidatePath("/urunler/kategoriler");
      return reply(true, `“${result.name}” kategorisi eklendi.`);
    }
    const renamed = await renameCategory(token, id, result.name);
    revalidatePath("/urunler/kategoriler");
    return renamed
      ? reply(true, `Kategori adı “${result.name}” olarak kaydedildi.`)
      : reply(false, MISSING);
  } catch (error) {
    if (error instanceof AccessDenied) redirect("/giris?durum=yetki");
    const code = (error as { code?: string }).code;
    if (code === "23505")
      return reply(
        false,
        "Bu adda bir kategori zaten var. Büyük/küçük harf farkı yeni ad sayılmaz.",
      );
    if (code === "23503") {
      revalidatePath("/urunler/kategoriler");
      return reply(
        false,
        "Kategori silinmedi. Bu kategoriye bağlı ürün var; önce ürünlerin kategorisini değiştirin.",
      );
    }
    return reply(false, UNKNOWN);
  }
}
