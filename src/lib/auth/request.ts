import "server-only";
import { parseSetCookieHeader, toCookieOptions } from "better-auth/cookies";
import { cookies, headers } from "next/headers";
import { AccessDenied } from "@/lib/db/admin-transaction";
import { localConfig } from "@/lib/local/config";
import { getAuth } from "./server";

/** Goes through the library's HTTP handler, which also enforces its rate limit. */
export async function authRequest(path: string, body: object) {
  const incoming = await headers();
  const { origin } = localConfig();
  if (incoming.get("origin") !== origin) throw new AccessDenied();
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

export async function applyCookies(response: Response) {
  const jar = await cookies();
  for (const [name, cookie] of parseSetCookieHeader(
    response.headers.get("set-cookie") ?? "",
  )) {
    jar.set(name, cookie.value, toCookieOptions(cookie));
  }
}
