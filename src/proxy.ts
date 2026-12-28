import { type NextRequest, NextResponse } from "next/server";

/**
 * Only scripts of this answer may run: each gets the nonce from Next.js, so a
 * script that somebody managed to store as text stays text. Style attributes
 * of the charts need 'unsafe-inline'; they cannot run code.
 */
const policy = (nonce: string) =>
  [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${
      process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""
    }`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

// Authorization lives in the server DAL and PostgreSQL, not in this proxy.
export function proxy(request: NextRequest) {
  const csp = policy(Buffer.from(crypto.randomUUID()).toString("base64"));
  // Next.js reads the nonce for its own scripts from the request.
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

// Everything but the public files: a new page cannot be forgotten here.
export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg).*)"],
};
