import type { BetterAuthOptions } from "better-auth";
import type { Pool } from "pg";
import type { LocalConfig } from "./config.ts";

// Server and offline provisioning tools only; never imported by clients.
export function authOptions(config: LocalConfig, pool: Pool) {
  return {
    appName: "StockMind",
    baseURL: config.origin,
    secret: config.secret,
    database: pool,
    trustedOrigins: [config.origin],
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },
    session: {
      expiresIn: 8 * 60 * 60,
      disableSessionRefresh: true,
      cookieCache: { enabled: false },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/change-password": { window: 60, max: 5 },
      },
    },
    advanced: {
      database: { generateId: "uuid" },
      cookiePrefix: "stockmind",
      // Local HTTP only. E must use HTTPS and a different Auth provider.
      useSecureCookies: false,
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", path: "/" },
      // Set only by our server; no client-supplied forwarding header is trusted.
      ipAddress: { ipAddressHeaders: ["x-stockmind-local-ip"] },
    },
    logger: { disabled: true },
  } satisfies BetterAuthOptions;
}
