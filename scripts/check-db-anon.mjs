import { mkdir, writeFile } from "node:fs/promises";

const expectedUrl = "https://ulebuqbhambulpkmewkg.supabase.co";
const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Yanlış projeye/anahtara yapılan başarısız istek erişim reddi kanıtı sayılmaz.
if (projectUrl !== expectedUrl) {
  throw new Error(
    "Doğrulanmış geliştirme projesinin Supabase URL ayarı gerekli.",
  );
}
if (!publishableKey?.startsWith("sb_publishable_")) {
  throw new Error("Geliştirme projesinin yayımlanabilir anahtarı gerekli.");
}

const headers = { apikey: publishableKey };
const settings = await fetch(`${projectUrl}/auth/v1/settings`, {
  headers,
  signal: AbortSignal.timeout(15000),
});
if (!settings.ok) {
  throw new Error(`Anahtar/proje kontrolü başarısız: HTTP ${settings.status}.`);
}
await settings.body?.cancel();

const results = [];
for (const table of [
  "allowed_users",
  "categories",
  "products",
  "stock_movements",
]) {
  const response = await fetch(
    `${projectUrl}/rest/v1/${table}?select=*&limit=1`,
    {
      headers,
      signal: AbortSignal.timeout(15000),
    },
  );
  // Başarılı yanıtta olası kullanıcı verisi okunmaz/yazdırılmaz.
  let errorCode = null;
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    errorCode = typeof error?.code === "string" ? error.code : null;
  } else {
    await response.body?.cancel();
  }
  results.push({
    table,
    status: response.status,
    errorCode,
    passed: [401, 403].includes(response.status) && errorCode === "42501",
  });
}

const evidence = {
  checkedAt: new Date().toISOString(),
  projectRef: "ulebuqbhambulpkmewkg",
  authSettingsStatus: settings.status,
  results,
  passed: results.every((result) => result.passed),
};
await mkdir("test-results/faz-3", { recursive: true });
await writeFile(
  "test-results/faz-3/anon-api.json",
  `${JSON.stringify(evidence, null, 2)}\n`,
);
console.log(JSON.stringify(evidence, null, 2));
if (!evidence.passed) process.exitCode = 1;
