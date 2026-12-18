"use client";

import { useActionState } from "react";
import { signOut } from "@/app/giris/actions";
import { Button } from "@/components/ui/button";

export function LogoutForm() {
  const [state, action, pending] = useActionState(signOut, { message: "" });
  return (
    <form action={action} className="logout-form" aria-busy={pending}>
      <Button variant="secondary" type="submit" disabled={pending}>
        {pending ? "Çıkış yapılıyor…" : "Çıkış yap"}
      </Button>
      {state.message && <p role="alert">{state.message}</p>}
    </form>
  );
}
