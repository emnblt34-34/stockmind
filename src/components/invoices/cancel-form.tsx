"use client";

import { useActionState, useState } from "react";
import { removeInvoice } from "@/app/(protected)/faturalar/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";

export function CancelInvoice({
  id,
  movesStock,
}: {
  id: string;
  movesStock: boolean;
}) {
  const [state, action, pending] = useActionState(removeInvoice, {
    message: "",
  });
  // The keys keep the asking button from turning into the submit button.
  const [asked, setAsked] = useState(false);
  return (
    <Card className="no-print">
      <div className="section-heading">
        <h2>Yanlış mı girdiniz?</h2>
      </div>
      <form action={action} className="form-section" aria-busy={pending}>
        {state.message && (
          <Notice id="fatura-iptal-edilmedi" ok={false} focusKey={state}>
            {state.message}
          </Notice>
        )}
        <p>
          Fatura silinmez, iptal edilir ve listede kalır.
          {movesStock && " Stok, ters bir düzeltme hareketiyle geri alınır."}
        </p>
        <input type="hidden" name="id" value={id} />
        <div className="form-actions actions-start">
          {asked ? (
            <>
              <Button
                key="evet"
                type="submit"
                variant="danger"
                disabled={pending}
              >
                Evet, iptal et
              </Button>
              <Button
                key="hayir"
                variant="secondary"
                disabled={pending}
                onClick={() => setAsked(false)}
              >
                Vazgeç
              </Button>
            </>
          ) : (
            <Button
              key="sor"
              variant="secondary"
              onClick={() => setAsked(true)}
            >
              Faturayı iptal et
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}
