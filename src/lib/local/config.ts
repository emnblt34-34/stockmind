import { readFileSync } from "node:fs";
import { join } from "node:path";

export type LocalConfig = {
  origin: string;
  secret: string;
  database: { host: string; port: number; database: string };
  auth: { user: string; password: string };
  app: { user: string; password: string };
};

export function localConfig(): LocalConfig {
  const directory = process.env.LOCALAPPDATA;
  if (!directory) throw new Error("Yerel çalışma dizini bulunamadı.");
  const value = JSON.parse(
    readFileSync(
      join(directory, "StockMind", "auth-local", "runtime.json"),
      "utf8",
    ),
  ) as LocalConfig;
  if (
    value.origin !== "http://127.0.0.1:3000" ||
    typeof value.secret !== "string" ||
    value.secret.length < 32 ||
    value.database?.host !== "127.0.0.1" ||
    value.database?.port !== 54329 ||
    value.database?.database !== "stockmind_dev" ||
    value.auth?.user !== "stockmind_auth" ||
    value.app?.user !== "stockmind_app" ||
    !value.auth.password ||
    !value.app.password
  )
    throw new Error("Yerel bağlantı yapılandırması geçersiz.");
  return value;
}
