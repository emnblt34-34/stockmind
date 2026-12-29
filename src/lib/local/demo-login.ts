/**
 * "admin" may be typed instead of an address. It belongs to the account that
 * `local-auth.ps1 -Action DemoLogin` prepares, whose password is public. That
 * is acceptable only while the app answers on 127.0.0.1; stage E must drop it.
 */
export const DEMO_NAME = "admin";
export const DEMO_EMAIL = "admin@stockmind.local";

export const loginEmail = (typed: string) =>
  typed.trim().toLowerCase() === DEMO_NAME ? DEMO_EMAIL : typed.trim();
