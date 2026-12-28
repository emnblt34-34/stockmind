"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminForForm } from "@/lib/auth/access";
import { AccessDenied } from "@/lib/db/admin-transaction";
import { findTakenCodes, importProducts } from "@/lib/products/data";
import { type PreviewRow, parseImport } from "@/lib/products/import";

export type ImportState = {
  ok: boolean;
  message: string;
  /** The text that was checked; a changed text needs a new check. */
  checked: string | null;
  preview: PreviewRow[];
  saved?: number;
};

export async function importList(
  _previous: ImportState,
  form: FormData,
): Promise<ImportState> {
  const access = await requireAdminForForm();
  const text = form.get("table");
  const fail = (message: string, preview: PreviewRow[] = []): ImportState => ({
    ok: false,
    message,
    checked: null,
    preview,
  });
  // Saving twice cannot double anything: every product code is unique.
  const unknown = fail(
    "İşlemin sonucu doğrulanamadı. Ürünler sayfasını kontrol edin; aynı listeyi yeniden denerseniz var olan ürünler ikinci kez eklenmez.",
  );
  const parsed = parseImport(text);
  if (!parsed.ok) return fail(parsed.message);
  if (!access) return unknown;
  const { rows, preview } = parsed;
  try {
    const taken = await findTakenCodes(
      access.token,
      preview.map((row) => row.sku),
      rows.flatMap(({ product }) => product.barcode ?? []),
    );
    const barcodes = new Map(
      rows.map(({ product }) => [product.sku, product.barcode]),
    );
    for (const row of preview) {
      if (taken.skus.has(row.sku))
        row.errors.push(`${row.sku} kodu kayıtlı bir üründe kullanılıyor.`);
      const barcode = barcodes.get(row.sku);
      if (barcode && taken.barcodes.has(barcode))
        row.errors.push("Bu barkod kayıtlı bir üründe kullanılıyor.");
    }
    const wrong = preview.filter((row) => row.errors.length > 0).length;
    if (wrong > 0)
      return fail(
        `${wrong} satırda sorun var, hiçbir ürün eklenmedi. Satırları düzeltip yeniden kontrol edin.`,
        preview,
      );
    if (form.get("intent") !== "save")
      return {
        ok: true,
        message: `${rows.length} satır hazır. Aşağıdaki listeye bakıp onaylayın; henüz hiçbir şey kaydedilmedi.`,
        checked: text as string,
        preview,
      };
    await importProducts(access.token, rows);
  } catch (error) {
    if (error instanceof AccessDenied) redirect("/giris?durum=yetki");
    if ((error as { code?: string }).code === "23505")
      return fail(
        "Hiçbir ürün eklenmedi. Bir ürün kodu veya barkod az önce başka bir ürüne verildi; yeniden kontrol edin.",
      );
    return unknown;
  }
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: `${rows.length} ürün eklendi.`,
    checked: null,
    preview: [],
    saved: rows.length,
  };
}
