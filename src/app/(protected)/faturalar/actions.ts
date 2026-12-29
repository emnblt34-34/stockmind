"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminForForm } from "@/lib/auth/access";
import { type BatchState, parseInvoiceLines } from "@/lib/batches/input";
import { describeRefusal, refusedState } from "@/lib/batches/refusal";
import { AccessDenied } from "@/lib/db/admin-transaction";
import {
  cancelInvoice,
  readInvoiceStart,
  saveInvoice,
} from "@/lib/invoices/data";
import { isInvoiceKind, NUMBER_MAX, PARTY_MAX } from "@/lib/invoices/view";
import { isDay } from "@/lib/lists/params";
import { UNKNOWN_RESULT } from "@/lib/movements/input";
import { isUuid } from "@/lib/products/input";
import { NOTE_MAX } from "@/lib/suppliers/input";
import { parseOptionalText } from "@/lib/validation/text";

export type InvoicePayload = {
  /** The id of the invoice itself: saving again cannot make a second one. */
  requestId: string;
  kind: unknown;
  number: unknown;
  party: unknown;
  day: unknown;
  note: unknown;
  movesStock: unknown;
  lines: unknown;
};

// Both actions are callable directly over HTTP with any content.
export async function addInvoice(payload: InvoicePayload): Promise<BatchState> {
  const access = await requireAdminForForm();
  const { requestId, kind, movesStock } = payload ?? {};
  const known = typeof requestId === "string" && isUuid(requestId);
  const fail = (message: string, lineErrors = {}): BatchState => ({
    ok: false,
    message,
    lineErrors,
    requestId: known ? requestId : randomUUID(),
  });
  if (!known || !isInvoiceKind(kind) || typeof movesStock !== "boolean")
    return fail("Fatura kaydedilmedi. Sayfayı yenileyip yeniden deneyin.");
  const number = parseOptionalText(payload.number, "Fatura no", NUMBER_MAX);
  if (!number.ok) return fail(number.message);
  if (!number.value) return fail("Fatura numarasını yazın.");
  const party = parseOptionalText(payload.party, "Firma / müşteri", PARTY_MAX);
  if (!party.ok) return fail(party.message);
  if (!party.value)
    return fail(
      kind === "purchase"
        ? "Faturayı kesen firmanın adını yazın."
        : "Müşterinin adını yazın.",
    );
  const day = typeof payload.day === "string" ? payload.day : "";
  if (!isDay(day) || day < "2000-01-01")
    return fail("Fatura tarihini geçerli bir gün olarak seçin.");
  const note = parseOptionalText(payload.note, "Not", NOTE_MAX);
  if (!note.ok) return fail(note.message);
  const parsed = parseInvoiceLines(payload.lines);
  if (!parsed.ok) return fail(parsed.message, parsed.lineErrors);
  if (!access) return fail(UNKNOWN_RESULT);
  try {
    if (day > (await readInvoiceStart(access.token)).today)
      return fail("Fatura tarihi bugünden sonra olamaz.");
    await saveInvoice(access.token, requestId, {
      kind,
      number: number.value,
      party: party.value,
      day,
      note: note.value,
      movesStock,
      lines: parsed.lines,
    });
  } catch (error) {
    if (error instanceof AccessDenied) redirect("/giris?durum=yetki");
    revalidatePath("/", "layout");
    return refusedState(error, requestId);
  }
  revalidatePath("/", "layout");
  redirect(`/faturalar/${requestId}?sonuc=kaydedildi`);
}

export async function removeInvoice(
  _previous: { message: string },
  form: FormData,
): Promise<{ message: string }> {
  const access = await requireAdminForForm();
  if (!access) return { message: UNKNOWN_RESULT };
  const id = form.get("id");
  if (typeof id !== "string" || !isUuid(id))
    return { message: "Fatura bulunamadı." };
  try {
    if (!(await cancelInvoice(access.token, id)))
      return { message: "Fatura bulunamadı." };
  } catch (error) {
    if (error instanceof AccessDenied) redirect("/giris?durum=yetki");
    const { constraint } = error as { constraint?: string };
    if (constraint === "stock_movements_stock_sufficient")
      return {
        message:
          "Fatura iptal edilmedi. Bu faturayla giren ürünlerin bir kısmı stoktan çıkmış; geri alınacak kadar stok yok.",
      };
    if (constraint === "stock_movements_product_active")
      return {
        message:
          "Fatura iptal edilmedi. İçindeki bir ürün arşivde; önce arşivden çıkarın.",
      };
    return { message: describeRefusal(error).message };
  }
  revalidatePath("/", "layout");
  redirect(`/faturalar/${id}?sonuc=iptal`);
}
