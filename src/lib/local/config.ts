import { readFileSync } from "node:fs";
import { join } from "node:path";

export type LocalConfig = {
  origin: string;
  secret: string;
  database: { host: string; port: number; database: string };
  auth: { user: string; password: string };
  app: { user: string; password: string };
};

// Test uses its own cluster, port, secrets and origin, never the Dev data.
const targets = {
  dev: { folder: "auth-local", origin: "http://127.0.0.1:3000", port: 54329 },
  test: { folder: "auth-test", origin: "http://127.0.0.1:3100", port: 54330 },
};

export function localTarget() {
  const name = process.env.STOCKMIND_LOCAL_ENV || "dev";
  if (name !== "dev" && name !== "test")
    throw new Error("Yerel ortam adı geçersiz.");
  const directory = process.env.LOCALAPPDATA;
  if (!directory) throw new Error("Yerel çalışma dizini bulunamadı.");
  const { folder, origin, port } = targets[name];
  return {
    name,
    origin,
    port,
    configPath: join(directory, "StockMind", folder, "runtime.json"),
  };
}

export function localConfig(): LocalConfig {
  const target = localTarget();
  const value = JSON.parse(
    readFileSync(target.configPath, "utf8"),
  ) as LocalConfig;
  if (
    value.origin !== target.origin ||
    typeof value.secret !== "string" ||
    value.secret.length < 32 ||
    value.database?.host !== "127.0.0.1" ||
    value.database?.port !== target.port ||
    value.database?.database !== "stockmind_dev" ||
    value.auth?.user !== "stockmind_auth" ||
    value.app?.user !== "stockmind_app" ||
    !value.auth.password ||
    !value.app.password
  )
    throw new Error("Yerel bağlantı yapılandırması geçersiz.");
  return value;
}
