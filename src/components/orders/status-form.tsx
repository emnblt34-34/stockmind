"use client";

import { useActionState, useState } from "react";
import { changeOrderStatus } from "@/app/(protected)/siparisler/actions";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import type { OrderStatus } from "@/lib/orders/view";

export function OrderStatusForm({
  id,
  status,
}: {
  id: string;
  status: OrderStatus;
}) {
  const [state, action, pending] = useActionState(changeOrderStatus, {
    ok: false,
    message: "",
  });
  // Cancelling cannot be undone, so it takes a second click.
  const [asked, setAsked] = useState(false);
  const open = status === "draft" || status === "ordered";
  if (!open && !state.message) return null;
  return (
    <form action={action} className="page-stack no-print" aria-busy={pending}>
      {state.message && (
        <Notice id="durum-sonuc" ok={state.ok} focusKey={state}>
          {state.message}
        </Notice>
      )}
      {open && (
        <>
          <input type="hidden" name="id" value={id} />
          <div className="form-actions actions-start">
            {status === "draft" && !asked && (
              <Button
                type="submit"
                name="status"
                value="ordered"
                disabled={pending}
              >
                Siparişi verdim
              </Button>
            )}
            {asked ? (
              <>
                <p className="confirm-text">
                  {status === "ordered"
                    ? "Gelmeyen ürünler artık beklenmeyecek. Emin misiniz?"
                    : "Taslak iptal edilecek. Emin misiniz?"}
                </p>
                <Button
                  key="evet"
                  type="submit"
                  variant="danger"
                  name="status"
                  value="cancelled"
                  disabled={pending}
                >
                  Evet, iptal et
                </Button>
                <Button
                  variant="secondary"
                  disabled={pending}
                  onClick={() => setAsked(false)}
                >
                  Hayır
                </Button>
              </>
            ) : (
              <Button
                key="sor"
                variant="secondary"
                disabled={pending}
                onClick={() => setAsked(true)}
              >
                Siparişi iptal et
              </Button>
            )}
          </div>
        </>
      )}
    </form>
  );
}
