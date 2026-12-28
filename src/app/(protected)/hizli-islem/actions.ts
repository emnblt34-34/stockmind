"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminForForm } from "@/lib/auth/access";
import { recordBatch, recordCount } from "@/lib/batches/data";
import {
  type BatchState,
  parseCountLines,
  parseQuantityLines,
} from "@/lib/batches/input";
import { refusedState } from "@/lib/batches/refusal";
import { AccessDenied } from "@/lib/db/admin-transaction";
import { adet, REASON_MAX, UNKNOWN_RESULT } from "@/lib/movements/input";
import { isUuid } from "@/lib/products/input";
import { parseOptionalText } from "@/lib/validation/text";

const BROKEN: BatchState = {
  ok: false,
  message: "İşlem kaydedilmedi. Sayfayı yenileyip yeniden deneyin.",
  lineErrors: {},
  requestId: "",
};
const broken = (): BatchState => ({ ...BROKEN, requestId: randomUUID() });

type Payload = {
  requestId: string;
  lines: unknown;
  reason: unknown;
  type?: unknown;
};

// Callable directly over HTTP with any content: nothing here trusts its type.
// The session is checked here, the permission again inside the transaction.
export async function saveBatch(payload: Payload): Promise<BatchState> {
  const access = await requireAdminForForm();
  const { requestId, type, lines: raw, reason: note } = payload ?? {};
  if (typeof requestId !== "string" || !isUuid(requestId)) return broken();
  if (type !== "in" && type !== "out") return broken();
  const fail = (message: string, lineErrors = {}): BatchState => ({
    ok: false,
    message,
    lineErrors,
    requestId,
  });
  const reason = parseOptionalText(note, "Açıklama", REASON_MAX);
  if (!reason.ok) return fail(reason.message);
  const parsed = parseQuantityLines(raw);
  if (!parsed.ok) return fail(parsed.message, parsed.lineErrors);
  // This one was not saved, but an earlier one with the same id may have been.
  if (!access) return fail(UNKNOWN_RESULT);
  const { lines } = parsed;
  const total = lines.reduce((sum, line) => sum + line.quantity, 0);
  try {
    const { replayed } = await recordBatch(
      access.token,
      requestId,
      type,
      lines,
      reason.value,
    );
    revalidatePath("/", "layout");
    return {
      ok: true,
      message: replayed
        ? "Bu işlem daha önce kaydedilmişti; ikinci kez eklenmedi."
        : `${type === "in" ? "Mal girişi" : "Stok çıkışı"} kaydedildi: ${lines.length} ürün, toplam ${adet(total)}.`,
      lineErrors: {},
      requestId: randomUUID(),
    };
  } catch (error) {
    if (error instanceof AccessDenied) redirect("/giris?durum=yetki");
    revalidatePath("/", "layout");
    return refusedState(error, requestId);
  }
}

export async function saveCount(payload: Payload): Promise<BatchState> {
  const access = await requireAdminForForm();
  const { requestId, lines: raw, reason: note } = payload ?? {};
  if (typeof requestId !== "string" || !isUuid(requestId)) return broken();
  const fail = (message: string, lineErrors = {}): BatchState => ({
    ok: false,
    message,
    lineErrors,
    requestId,
  });
  const reason = parseOptionalText(note, "Sayım notu", 200);
  if (!reason.ok) return fail(reason.message);
  const parsed = parseCountLines(raw);
  if (!parsed.ok) return fail(parsed.message, parsed.lineErrors);
  if (!access) return fail(UNKNOWN_RESULT);
  try {
    const saved = await recordCount(
      access.token,
      requestId,
      parsed.lines,
      reason.value ? `Stok sayımı: ${reason.value}` : "Stok sayımı",
    );
    revalidatePath("/", "layout");
    return {
      ok: true,
      message: saved.replayed
        ? "Bu sayım daha önce kaydedilmişti; ikinci kez eklenmedi."
        : saved.changed === 0
          ? `Sayım tamam: ${parsed.lines.length} ürün kayıtla aynı, düzeltme gerekmedi.`
          : `Sayım kaydedildi: ${parsed.lines.length} üründen ${saved.changed} tanesi düzeltildi. Eksik ${adet(saved.missing)}, fazla ${adet(saved.extra)}.`,
      lineErrors: {},
      requestId: randomUUID(),
    };
  } catch (error) {
    if (error instanceof AccessDenied) redirect("/giris?durum=yetki");
    revalidatePath("/", "layout");
    return refusedState(error, requestId);
  }
}
