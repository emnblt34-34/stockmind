"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  changePassword,
  chooseTheme,
  closeOtherSessions,
  type SettingsState,
  saveBusinessInfo,
} from "@/app/(protected)/ayarlar/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { type Theme, themes } from "@/lib/settings/theme";

const initial: SettingsState = { ok: false, message: "", errors: {} };

function useSettings(
  save: (state: SettingsState, form: FormData) => Promise<SettingsState>,
) {
  const [state, action, pending] = useActionState(save, initial);
  const form = useRef<HTMLFormElement>(null);
  const invalid = Object.keys(state.errors).length > 0;
  useEffect(() => {
    if (Object.keys(state.errors).length > 0)
      form.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [state]);
  return {
    state,
    action,
    pending,
    form,
    focusKey: invalid ? undefined : state,
  };
}

export function BusinessForm({
  business,
}: {
  business: { name: string; phone: string; address: string };
}) {
  const { state, action, pending, form, focusKey } =
    useSettings(saveBusinessInfo);
  const values = state.values ?? business;
  return (
    <Card>
      <div className="section-heading">
        <h2>İşletme bilgileri</h2>
        <p className="muted basis-full">
          Menüde ve yazdırılan siparişte görünür.
        </p>
      </div>
      <form
        ref={form}
        action={action}
        noValidate
        aria-busy={pending}
        className="form-section"
      >
        {state.message && (
          <Notice id="isletme-sonuc" ok={state.ok} focusKey={focusKey}>
            {state.message}
          </Notice>
        )}
        <Field id="isletme-ad" label="İşletme adı" error={state.errors.name}>
          {(control) => (
            <input
              {...control}
              name="name"
              autoComplete="organization"
              maxLength={100}
              defaultValue={values.name}
              disabled={pending}
            />
          )}
        </Field>
        <Field
          id="isletme-telefon"
          label="Telefon (isteğe bağlı)"
          error={state.errors.phone}
        >
          {(control) => (
            <input
              {...control}
              name="phone"
              type="tel"
              autoComplete="off"
              maxLength={30}
              defaultValue={values.phone}
              disabled={pending}
            />
          )}
        </Field>
        <Field
          id="isletme-adres"
          label="Adres (isteğe bağlı)"
          error={state.errors.address}
        >
          {(control) => (
            <input
              {...control}
              name="address"
              autoComplete="off"
              maxLength={300}
              defaultValue={values.address}
              disabled={pending}
            />
          )}
        </Field>
        <div className="form-actions">
          <Button type="submit" disabled={pending}>
            {pending ? "Kaydediliyor…" : "Bilgileri kaydet"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function ThemeForm({ theme }: { theme: Theme }) {
  return (
    <Card>
      <div className="section-heading" id="gorunum">
        <h2>Görünüm</h2>
        <p className="muted basis-full">Yalnız bu tarayıcıda değişir.</p>
      </div>
      <form action={chooseTheme} className="form-section">
        <div className="theme-choice">
          {(Object.keys(themes) as Theme[]).map((value) => (
            <button
              key={value}
              type="submit"
              name="tema"
              value={value}
              aria-pressed={theme === value}
              className="theme-button"
            >
              <span
                className={`theme-sample theme-${value}`}
                aria-hidden="true"
              />
              <strong>{themes[value].label}</strong>
              <span className="muted">{themes[value].help}</span>
            </button>
          ))}
        </div>
      </form>
    </Card>
  );
}

const passwords = [
  {
    name: "currentPassword",
    label: "Şimdiki şifre",
    autoComplete: "current-password",
  },
  {
    name: "newPassword",
    label: "Yeni şifre",
    autoComplete: "new-password",
    help: "En az 12 karakter. Birkaç kelimeyi tireyle birleştirmek kolaydır.",
  },
  {
    name: "repeatPassword",
    label: "Yeni şifre, tekrar",
    autoComplete: "new-password",
  },
];

export function PasswordForm({ changed }: { changed: boolean }) {
  const { state, action, pending, form, focusKey } =
    useSettings(changePassword);
  return (
    <Card>
      <div className="section-heading" id="sifre">
        <h2>Şifre değiştir</h2>
        <p className="muted basis-full">
          Diğer cihazlarda açık kalan oturumlar da kapanır.
        </p>
      </div>
      <form
        ref={form}
        action={action}
        noValidate
        aria-busy={pending}
        className="form-section"
      >
        {state.message && (
          <Notice id="sifre-sonuc" ok={state.ok} focusKey={focusKey}>
            {state.message}
          </Notice>
        )}
        {changed && !state.message && (
          <Notice id="sifre-degisti" ok focusKey={changed}>
            Şifreniz değişti. Diğer cihazlardaki oturumlar kapatıldı; burada
            açık kaldınız.
          </Notice>
        )}
        {passwords.map(({ name, label, autoComplete, help }) => (
          <Field
            key={name}
            id={`sifre-${name}`}
            label={label}
            help={help}
            error={state.errors[name]}
          >
            {(control) => (
              <input
                {...control}
                name={name}
                type="password"
                autoComplete={autoComplete}
                maxLength={128}
                disabled={pending}
              />
            )}
          </Field>
        ))}
        <div className="form-actions">
          <Button type="submit" disabled={pending}>
            {pending ? "Değiştiriliyor…" : "Şifreyi değiştir"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function SessionsForm() {
  const { state, action, pending } = useSettings(closeOtherSessions);
  return (
    <Card>
      <div className="section-heading">
        <h2>Diğer oturumlar</h2>
      </div>
      <form action={action} className="form-section" aria-busy={pending}>
        {state.message && (
          <Notice id="oturum-sonuc" ok={state.ok} focusKey={state}>
            {state.message}
          </Notice>
        )}
        <p>
          Başka bir bilgisayarda açık bıraktıysanız buradan kapatabilirsiniz. Bu
          tarayıcıdaki oturumunuz açık kalır.
        </p>
        <div className="form-actions actions-start">
          <Button type="submit" variant="secondary" disabled={pending}>
            {pending ? "Kapatılıyor…" : "Diğer oturumları kapat"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
