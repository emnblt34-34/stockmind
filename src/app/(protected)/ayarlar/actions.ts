"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireAdminForForm } from "@/lib/auth/access";
import { applyCookies, authRequest } from "@/lib/auth/request";
import { AccessDenied } from "@/lib/db/admin-transaction";
import { saveBusiness } from "@/lib/settings/data";
import { parseTheme, THEME_COOKIE } from "@/lib/settings/theme";
import { normalizeName } from "@/lib/validation/name";
import { parseOptionalText, parsePhone } from "@/lib/validation/text";

export type SettingsState = {
  ok: boolean;
  message: string;
  errors: Record<string, string>;
  values?: Record<string, string>;
};
const UNREACHABLE = "Hizmete ulaşılamadı. Biraz sonra yeniden deneyin.";
const read = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
};

export async function saveBusinessInfo(
  _previous: SettingsState,
  form: FormData,
): Promise<SettingsState> {
  const access = await requireAdminForForm();
  const values = {
    name: read(form, "name").slice(0, 300),
    phone: read(form, "phone").slice(0, 100),
    address: read(form, "address").slice(0, 600),
  };
  if (!access) return { ok: false, message: UNREACHABLE, errors: {}, values };
  const name = normalizeName(form.get("name"), "İşletme", 100);
  const phone = parsePhone(form.get("phone"));
  const address = parseOptionalText(form.get("address"), "Adres", 300);
  if (!name.ok || !phone.ok || !address.ok) {
    const errors: Record<string, string> = {};
    if (!name.ok) errors.name = name.message;
    if (!phone.ok) errors.phone = phone.message;
    if (!address.ok) errors.address = address.message;
    return {
      ok: false,
      message: "Bilgiler kaydedilmedi. İşaretli alanları düzeltin.",
      errors,
      values,
    };
  }
  try {
    await saveBusiness(access.token, {
      name: name.name,
      phone: phone.value,
      address: address.value,
    });
  } catch (error) {
    if (error instanceof AccessDenied) redirect("/giris?durum=yetki");
    return { ok: false, message: UNREACHABLE, errors: {}, values };
  }
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: "İşletme bilgileri kaydedildi.",
    errors: {},
    values: {
      name: name.name,
      phone: phone.value ?? "",
      address: address.value ?? "",
    },
  };
}

export async function changePassword(
  _previous: SettingsState,
  form: FormData,
): Promise<SettingsState> {
  const access = await requireAdminForForm();
  const refuse = (
    message: string,
    errors: Record<string, string> = {},
  ): SettingsState => ({ ok: false, message, errors });
  if (!access) return refuse(UNREACHABLE);
  const currentPassword = read(form, "currentPassword");
  const newPassword = read(form, "newPassword");
  const errors: Record<string, string> = {};
  if (!currentPassword || currentPassword.length > 128)
    errors.currentPassword = "Şimdiki şifrenizi yazın.";
  if (newPassword.length < 12 || newPassword.length > 128)
    errors.newPassword = "Yeni şifre 12-128 karakter olmalı.";
  else if (newPassword === currentPassword)
    errors.newPassword = "Yeni şifre şimdikinden farklı olmalı.";
  if (read(form, "repeatPassword") !== newPassword)
    errors.repeatPassword = "İki yeni şifre aynı değil.";
  if (Object.keys(errors).length > 0)
    return refuse("Şifre değiştirilmedi. İşaretli alanları düzeltin.", errors);
  try {
    const response = await authRequest("change-password", {
      currentPassword,
      newPassword,
      revokeOtherSessions: true,
    });
    if (response.status === 429)
      return refuse("Çok fazla deneme yapıldı. Bir dakika bekleyin.");
    if (!response.ok) {
      const { code } = await response.json();
      return code === "INVALID_PASSWORD"
        ? refuse("Şifre değiştirilmedi.", {
            currentPassword: "Şimdiki şifre yanlış.",
          })
        : refuse(UNREACHABLE);
    }
    // The old session ended with the others; this is the new one.
    await applyCookies(response);
  } catch {
    return refuse(UNREACHABLE);
  }
  // This request still carries the ended session, so the page is not drawn
  // here but by the next request, which has the new one.
  redirect("/ayarlar?sonuc=sifre");
}

export async function closeOtherSessions(
  _previous: SettingsState,
): Promise<SettingsState> {
  const access = await requireAdminForForm();
  if (!access) return { ok: false, message: UNREACHABLE, errors: {} };
  try {
    const response = await authRequest("revoke-other-sessions", {});
    if (!response.ok) return { ok: false, message: UNREACHABLE, errors: {} };
  } catch {
    return { ok: false, message: UNREACHABLE, errors: {} };
  }
  return {
    ok: true,
    message: "Diğer bütün oturumlar kapatıldı. Yalnız bu oturum açık.",
    errors: {},
  };
}

/** A look, not data: it belongs to this browser and is kept in a cookie. */
export async function chooseTheme(form: FormData) {
  await requireAdminForForm();
  (await cookies()).set(THEME_COOKIE, parseTheme(form.get("tema")), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidatePath("/", "layout");
}
