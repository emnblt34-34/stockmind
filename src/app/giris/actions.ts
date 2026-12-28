"use server";

import { parseSetCookieHeader, toCookieOptions } from "better-auth/cookies";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth/server";
import { AccessDenied, withAdminTransaction } from "@/lib/db/admin-transaction";
import { pools } from "@/lib/db/pools";
import { localConfig } from "@/lib/local/config";

/** `email` refills the form, which React empties after every answer. */
export type AuthFormState = { message: string; email?: string };

async function authRequest(path: string, body: object) {
  const incoming = await headers();
  const { origin } = localConfig();
  if (incoming.get("origin") !== origin) throw new AccessDenied();
  // The library's HTTP handler also enforces its rate limiter.
  return getAuth().handler(
    new Request(`${origin}/api/auth/${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        origin,
        cookie: incoming.get("cookie") ?? "",
        "x-stockmind-local-ip": "127.0.0.1",
      },
      body: JSON.stringify(body),
    }),
  );
}

async function applyCookies(response: Response) {
  const jar = await cookies();
  for (const [name, cookie] of parseSetCookieHeader(
    response.headers.get("set-cookie") ?? "",
  )) {
    jar.set(name, cookie.value, toCookieOptions(cookie));
  }
}

export async function signIn(
  _previous: AuthFormState,
  form: FormData,
): Promise<AuthFormState> {
  const email = form.get("email");
  const password = form.get("password");
  const fail = (message: string): AuthFormState => ({
    message,
    email: typeof email === "string" ? email.slice(0, 254) : "",
  });
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    email.trim().length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    password.length === 0 ||
    password.length > 128
  ) {
    return fail("Geçerli bir e-posta adresi ve şifre girin.");
  }
  try {
    const response = await authRequest("sign-in/email", {
      email: email.trim(),
      password,
    });
    if (!response.ok)
      return fail(
        response.status === 429
          ? "Çok fazla giriş denemesi yapıldı. Bir süre bekleyip tekrar deneyin."
          : response.status >= 500
            ? "Giriş hizmetine ulaşılamadı. Lütfen tekrar deneyin."
            : "Giriş yapılamadı. E-posta adresinizi ve şifrenizi kontrol edip tekrar deneyin.",
      );
    const session = (await response.json()) as { token: string };
    try {
      await withAdminTransaction(session.token, async () => undefined);
    } catch (error) {
      // No cookie is sent when permission fails; revoke the new session.
      await pools().auth.query(
        "delete from stockmind_auth.session where token = $1",
        [session.token],
      );
      if (error instanceof AccessDenied)
        return fail(
          "Erişim reddedildi. Bu panele yalnızca izinli işletme yöneticisi erişebilir.",
        );
      throw error;
    }
    await applyCookies(response);
  } catch {
    return fail("Giriş hizmetine ulaşılamadı. Lütfen tekrar deneyin.");
  }
  revalidatePath("/", "layout");
  redirect("/");
}

export async function signOut(
  _previous: AuthFormState,
): Promise<AuthFormState> {
  try {
    const response = await authRequest("sign-out", {});
    if (!response.ok)
      return { message: "Çıkış tamamlanamadı. Lütfen tekrar deneyin." };
    await applyCookies(response);
  } catch {
    return { message: "Çıkış hizmetine ulaşılamadı. Lütfen tekrar deneyin." };
  }
  revalidatePath("/", "layout");
  redirect("/giris?durum=cikis");
}
