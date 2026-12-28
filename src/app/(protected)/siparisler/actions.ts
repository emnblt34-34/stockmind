"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminForForm } from "@/lib/auth/access";
import {
  type BatchState,
  parseOrderLines,
  parseQuantityLines,
} from "@/lib/batches/input";
import {
  describeRefusal,
  isOutdatedDraft,
  refusedState,
} from "@/lib/batches/refusal";
import { AccessDenied } from "@/lib/db/admin-transaction";
import { isDay } from "@/lib/lists/params";
import { adet, UNKNOWN_RESULT } from "@/lib/movements/input";
import { receiveOrder, saveOrder, setOrderStatus } from "@/lib/orders/data";
import { isUuid } from "@/lib/products/input";
import { NOTE_MAX } from "@/lib/suppliers/input";
import { parseOptionalText } from "@/lib/validation/text";

export type OrderPayload = {
  /** The id of the order itself: saving again cannot make a second one. */
  requestId: string;
  supplierId: unknown;
  expectedOn: unknown;
  note: unknown;
  lines: unknown;
  /** The saved version that the form shows; 0 for a new order. */
  revision?: unknown;
  /** Also tells that the order was given to the supplier. */
  place?: unknown;
};

const broken = (): BatchState => ({
  ok: false,
  message: "İşlem kaydedilmedi. Sayfayı yenileyip yeniden deneyin.",
  lineErrors: {},
  requestId: randomUUID(),
});

// Every action here is callable directly over HTTP with any content.
export async function saveDraft(payload: OrderPayload): Promise<BatchState> {
  const access = await requireAdminForForm();
  const { requestId: id, supplierId, expectedOn, note } = payload ?? {};
  if (typeof id !== "string" || !isUuid(id)) return broken();
  const fail = (message: string, lineErrors = {}): BatchState => ({
    ok: false,
    message,
    lineErrors,
    requestId: id,
  });
  if (typeof supplierId !== "string" || !isUuid(supplierId))
    return fail("Önce bir tedarikçi seçin.");
  const day = typeof expectedOn === "string" ? expectedOn : "";
  if (day && (!isDay(day) || day < "2000-01-01" || day > "2100-12-31"))
    return fail("Beklenen teslim gününü geçerli bir tarih olarak seçin.");
  const text = parseOptionalText(note, "Not", NOTE_MAX);
  if (!text.ok) return fail(text.message);
  const parsed = parseOrderLines(payload.lines);
  if (!parsed.ok) return fail(parsed.message, parsed.lineErrors);
  const revision = payload.revision ?? 0;
  if (!Number.isInteger(revision) || Math.abs(Number(revision)) > 2147483647)
    return broken();
  if (!access) return fail(UNKNOWN_RESULT);
  try {
    await saveOrder(access.token, id, {
      supplierId,
      expectedOn: day || null,
      note: text.value,
      lines: parsed.lines,
      revision: Number(revision),
      place: payload.place === true,
    });
  } catch (error) {
    if (error instanceof AccessDenied) redirect("/giris?durum=yetki");
    // An outdated form stays as it is: a refresh would quietly give it the new
    // version, and saving once more would then replace the other change.
    if (!isOutdatedDraft(error)) revalidatePath("/", "layout");
    // The id is that of the order, so it stays also after a refusal.
    return { ...refusedState(error, id), requestId: id };
  }
  revalidatePath("/", "layout");
  redirect(
    `/siparisler/${id}?sonuc=${payload.place === true ? "verildi" : "taslak"}`,
  );
}

export type StatusState = { ok: boolean; message: string };

export async function changeOrderStatus(
  _previous: StatusState,
  form: FormData,
): Promise<StatusState> {
  const access = await requireAdminForForm();
  if (!access) return { ok: false, message: UNKNOWN_RESULT };
  const id = form.get("id");
  const status = form.get("status");
  if (typeof id !== "string" || !isUuid(id))
    return { ok: false, message: "Sipariş bulunamadı." };
  if (status !== "ordered" && status !== "cancelled")
    return { ok: false, message: "Geçersiz işlem." };
  try {
    const saved = await setOrderStatus(access.token, id, status);
    revalidatePath("/", "layout");
    if (!saved) return { ok: false, message: "Sipariş bulunamadı." };
    return {
      ok: true,
      message:
        status === "ordered"
          ? "Sipariş verildi olarak işaretlendi. Ürünler gelince “Teslim al” bölümünü kullanın."
          : "Sipariş iptal edildi. Daha önce teslim alınan ürünler stokta kaldı.",
    };
  } catch (error) {
    if (error instanceof AccessDenied) redirect("/giris?durum=yetki");
    revalidatePath("/", "layout");
    return { ok: false, message: describeRefusal(error).message };
  }
}

export async function receive(payload: {
  requestId: string;
  orderId: unknown;
  lines: unknown;
}): Promise<BatchState> {
  const access = await requireAdminForForm();
  const { requestId, orderId } = payload ?? {};
  if (typeof requestId !== "string" || !isUuid(requestId)) return broken();
  const fail = (message: string, lineErrors = {}): BatchState => ({
    ok: false,
    message,
    lineErrors,
    requestId,
  });
  if (typeof orderId !== "string" || !isUuid(orderId))
    return fail("Sipariş bulunamadı.");
  const parsed = parseQuantityLines(payload.lines);
  if (!parsed.ok) return fail(parsed.message, parsed.lineErrors);
  if (!access) return fail(UNKNOWN_RESULT);
  try {
    const { status, replayed } = await receiveOrder(
      access.token,
      requestId,
      orderId,
      parsed.lines,
    );
    revalidatePath("/", "layout");
    const total = parsed.lines.reduce((sum, line) => sum + line.quantity, 0);
    return {
      ok: true,
      message: replayed
        ? "Bu teslimat daha önce kaydedilmişti; ikinci kez eklenmedi."
        : `${adet(total)} stoğa eklendi. ${status === "received" ? "Sipariş tamamlandı." : "Kalan ürünler bekleniyor."}`,
      lineErrors: {},
      requestId: randomUUID(),
    };
  } catch (error) {
    if (error instanceof AccessDenied) redirect("/giris?durum=yetki");
    revalidatePath("/", "layout");
    return refusedState(error, requestId);
  }
}
