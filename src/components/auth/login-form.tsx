"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { signIn } from "@/app/giris/actions";
import { Button } from "@/components/ui/button";

export function LoginForm({ initialMessage }: { initialMessage: string }) {
  const [state, action, pending] = useActionState(signIn, { message: "" });
  const [showPassword, setShowPassword] = useState(false);
  const alert = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state.message) alert.current?.focus();
  }, [state]);
  return (
    <form action={action} className="auth-form" aria-busy={pending}>
      {(state.message || initialMessage) && (
        <p
          ref={alert}
          id="auth-message"
          className="auth-message"
          role="status"
          tabIndex={-1}
        >
          {state.message || initialMessage}
        </p>
      )}
      <label htmlFor="email">E-posta adresi</label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        required
        maxLength={254}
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
          disabled={pending}
        />
        <Button
          variant="secondary"
          aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
          aria-pressed={showPassword}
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
