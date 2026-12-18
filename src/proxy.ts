import { NextResponse } from "next/server";

// Authorization lives in the server DAL and PostgreSQL, not in this proxy.
export function proxy() {
  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: [
    "/",
    "/giris",
    "/urunler/:path*",
    "/hareketler/:path*",
    "/analiz/:path*",
    "/api/:path*",
  ],
};
