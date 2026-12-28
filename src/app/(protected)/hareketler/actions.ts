"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminForForm } from "@/lib/auth/access";
import { AccessDenied } from "@/lib/db/admin-transaction";
import { recordMovement } from "@/lib/movements/data";
import {
  adet,
  type MovementErrors,
  movementSigns,
  movementTypes,
  parseMovement,
  signedAdet,
  UNKNOWN_RESULT,
} from "@/lib/movements/input";
import { isUuid } from "@/lib/products/input";
import { INTEGER_MAX } from "@/lib/validation/whole-number";

export type MovementState = {
  ok: boolean;
  message: string;
  errors: MovementErrors;
  /** Id of the next submission. It changes only once the last one is settled. */
  requestId: string;
};

const REFUSED = "Hareket kaydedilmedi. İşaretli alanları düzeltin.";

// Database refusals that the person can act on, by constraint name.
const refusals: Record<string, MovementErrors> = {
  stock_movements_product_id_fkey: {
    productId: "Ürün bulunamadı. Başka bir ürün seçin.",
  },
  stock_movements_product_active: {
    productId:
      "Bu ürün arşivlenmiş; yeni hareket eklenemez. Önce ürünü arşivden çıkarın.",
  },
  stock_movements_opening_first: {
    type: "Bu ürünün hareketi var. Açılış stoğu yalnız ilk hareket olabilir; “Stok girişi” seçin.",
  },
  products_stock_valid: {
    quantity: `Bu girişle stok ${adet(INTEGER_MAX)} sınırını aşıyor.`,
  },
};

// Callable directly over HTTP: the session is checked here and the permission
// again inside the transaction, both by the server and by the DB function.
export async function saveMovement(
  _previous: MovementState,
  form: FormData,
): Promise<MovementState> {
  const access = await requireAdminForForm();
  const requestId = form.get("requestId");
  if (typeof requestId !== "string" || !isUuid(requestId))
    return {
      ok: false,
      message: "Hareket kaydedilmedi. Sayfayı yenileyip yeniden deneyin.",
      errors: {},
      requestId: randomUUID(),
    };
  // An unsettled request keeps its id, so sending it again cannot count twice.
  const fail = (message: string, errors: MovementErrors = {}) => ({
    ok: false,
    message,
    errors,
    requestId,
  });

  const parsed = parseMovement({
    productId: form.get("productId"),
    type: form.get("type"),
    quantity: form.get("quantity"),
    reason: form.get("reason"),
  });
  if (!parsed.ok) return fail(REFUSED, parsed.errors);
  const { movement } = parsed;
  // This one was not saved, but an earlier one with the same id may have been.
  if (!access) return fail(UNKNOWN_RESULT);

  try {
    const saved = await recordMovement(access.token, requestId, movement);
    // Stock is shown on the product pages and on this form.
    revalidatePath("/", "layout");
    const subject = `“${saved.name}” (${saved.sku})`;
    return {
      ok: true,
      message: saved.replayed
        ? `Bu işlem daha önce kaydedilmişti; ikinci kez eklenmedi. ${subject} güncel stoğu ${adet(saved.stock)}.`
        : `${movementTypes[movement.type]} kaydedildi: ${subject}, ${signedAdet(movement.type, movement.quantity)}. Önceki stok ${adet(saved.stock - movementSigns[movement.type] * movement.quantity)}, yeni stok ${adet(saved.stock)}.`,
      errors: {},
      requestId: randomUUID(),
    };
  } catch (error) {
    if (error instanceof AccessDenied) redirect("/giris?durum=yetki");
    const { constraint = "", detail } = error as {
      constraint?: string;
      detail?: string;
    };
    if (constraint === "stock_movements_request_key") {
      revalidatePath("/", "layout");
      // The earlier content is stored, so this id is settled.
      return {
        ...fail(
          "Bu hareket kaydedilmedi. Önceki gönderiminiz farklı bilgilerle zaten kaydedilmiş. Hareket geçmişini kontrol edin; bu bilgileri ayrı bir hareket olarak eklemek istiyorsanız yeniden kaydedin.",
        ),
        requestId: randomUUID(),
      };
    }
    if (constraint === "stock_movements_stock_sufficient") {
      // Also refreshes the stock shown in the form. `detail` is the locked stock.
      revalidatePath("/", "layout");
      const current = Number(detail);
      return fail(
        `Yetersiz stok. ${movementTypes[movement.type]} kaydedilmedi; mevcut stok ${adet(current)}.`,
        {
          quantity:
            current > 0
              ? `Mevcut stok ${adet(current)} olduğundan ${adet(movement.quantity)} çıkış yapılamaz. En fazla ${adet(current)} yazın.`
              : "Bu ürünün stoğu 0 adet; çıkış yapılamaz. Önce stok girişi kaydedin.",
        },
      );
    }
    if (Object.hasOwn(refusals, constraint)) {
      revalidatePath("/", "layout");
      return fail(REFUSED, refusals[constraint]);
    }
    // The connection may drop after commit, so do not claim nothing changed.
    return fail(UNKNOWN_RESULT);
  }
}
