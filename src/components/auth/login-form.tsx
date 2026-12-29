"use client";

import { useActionState, useState } from "react";
import { type AuthFormState, signIn } from "@/app/giris/actions";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export function LoginForm({
  initialMessage,
  signedOut,
}: {
  initialMessage: string;
  /** The first message reports a finished sign-out, not a problem. */
  signedOut: boolean;
}) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(
    signIn,
    { message: "" },
  );
  const [showPassword, setShowPassword] = useState(false);
  // One answer for both fields: it must not tell which of them was wrong.
  const describedBy = state.message ? "auth-message" : undefined;
  return (
    <form action={action} className="auth-form" aria-busy={pending}>
      {(state.message || initialMessage) && (
        <Notice
          id="auth-message"
          ok={signedOut && !state.message}
          focusKey={state.message ? state : undefined}
        >
          {state.message || initialMessage}
        </Notice>
      )}
      <label htmlFor="email">E-posta adresi</label>
      <input
        id="email"
        name="email"
        // Not type="email": the browser would refuse the short name "admin".
        type="text"
        inputMode="email"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
        maxLength={254}
        defaultValue={state.email}
        aria-describedby={describedBy}
        disabled={pending}
      />
      <label htmlFor="password">Şifre</label>
      <div className="password-field">
        <input
          id="password"
          name="password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          required
          maxLength={128}
          aria-describedby={describedBy}
          disabled={pending}
        />
        <Button
          variant="secondary"
          aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
          onClick={() => setShowPassword(!showPassword)}
        >
          {showPassword ? "Gizle" : "Göster"}
        </Button>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Giriş yapılıyor…" : "Giriş yap"}
      </Button>
    </form>
  );
}
