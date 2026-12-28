import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { Pool } from "pg";
import { localConfig, localTarget } from "../src/lib/local/config.ts";
import { adminPool, createIdentity, provisioner } from "./lib/local-admin.mjs";

// T24 against real Next.js and PostgreSQL in the separate Test cluster.
// Credentials, cookies and account IDs are never written to evidence.
assert.equal(localTarget().name, "test", "Run through scripts/local-test.ps1.");
const config = localConfig();
const admin = await adminPool();
const app = new Pool({ ...config.database, ...config.app, max: 2 });
const output = "test-results/faz-5";
await mkdir(output, { recursive: true });
const PATH = "/urunler/kategoriler";
const url = `${config.origin}${PATH}`;
const checks = [];
const identities = [];
let browser;
let failure;
let started = false;
let currentCheck = "preflight";

async function check(name, run) {
  currentCheck = name;
  await run();
  checks.push({ name, result: "PASS" });
  console.log(`PASS ${name}`);
}
async function names() {
  const { rows } = await admin.query(
    "select name from public.categories order by created_at, id",
  );
  return rows.map((row) => row.name);
}
async function idOf(name) {
  const { rows } = await admin.query(
    "select id from public.categories where name = $1",
    [name],
  );
  assert.equal(rows.length, 1);
  return rows[0].id;
}
// Runs one statement as the restricted runtime role with a real session token.
async function asApp(token, sql, params = []) {
  const client = await app.connect();
  try {
    await client.query("begin");
    await client.query(
      "select set_config('stockmind.session_token', $1, true)",
      [token],
    );
    const result = await client.query(sql, params);
    await client.query("commit");
    return { rowCount: result.rowCount };
  } catch (error) {
    await client.query("rollback");
    return { code: error.code };
  } finally {
    client.release();
  }
}

try {
  await check("empty separate Test database", async () => {
    assert.equal(config.database.port, 54330);
    const { rows } = await admin.query(`select
      (select count(*) from public.allowed_users) + (select count(*) from public.categories) +
      (select count(*) from public.products) + (select count(*) from stockmind_auth."user") as count`);
    assert.equal(Number(rows[0].count), 0);
    started = true;
  });

  const provision = provisioner(config, admin);
  const password = randomBytes(30).toString("base64url");
  const email = `admin-${randomUUID()}@example.invalid`;
  const outsiderEmail = `outsider-${randomUUID()}@example.invalid`;
  identities.push(
    await createIdentity(provision, admin, { email, password, allowed: true }),
    await createIdentity(provision, admin, {
      email: outsiderEmail,
      password,
      allowed: false,
    }),
  );
  await admin.query('delete from stockmind_auth."rateLimit"');
  const outsiderResponse = await provision.api.signInEmail({
    body: { email: outsiderEmail, password },
    asResponse: true,
  });
  const outsiderCookie = outsiderResponse.headers
    .getSetCookie()[0]
    .split(";")[0];

  browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || "msedge",
  });
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  const external = new Set();
  page.on("pageerror", () => errors.push("pageerror"));
  page.on("request", (request) => {
    const target = new URL(request.url());
    if (/^https?:$/.test(target.protocol) && target.origin !== config.origin)
      external.add(target.origin);
  });
  const newName = page.getByLabel("Yeni kategori adı");
  const addButton = page.getByRole("button", { name: "Kategori ekle" });
  const notice = page.locator("#kategori-sonuc");
  const rename = (name) =>
    page.getByRole("button", { name: `${name} kategorisini düzenle` });
  const remove = (name) =>
    page.getByRole("button", { name: `${name} kategorisini sil` });
  async function add(name) {
    await newName.fill(name);
    await addButton.click();
  }

  await check("anonymous page visit goes to login", async () => {
    await page.goto(url);
    await expect(page).toHaveURL(/\/giris/);
  });
  await page.getByLabel("E-posta adresi").fill(email);
  await page.getByLabel("Şifre", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Giriş yap", exact: true }).click();
  await expect(page).toHaveURL(`${config.origin}/`);
  const { rows: sessions } = await admin.query(
    'select token from stockmind_auth.session where "userId" = $1',
    [identities[0]],
  );
  const { rows: outsiderSessions } = await admin.query(
    'select token from stockmind_auth.session where "userId" = $1',
    [identities[1]],
  );
  const adminToken = sessions[0].token;
  const outsiderToken = outsiderSessions[0].token;

  await check("empty state reached from the products page", async () => {
    await page.goto(`${config.origin}/urunler`);
    await page.getByRole("link", { name: "Kategorileri yönet" }).click();
    await expect(page).toHaveURL(url);
    await expect(page.getByText("Henüz kategori yok")).toBeVisible();
    await page.screenshot({ path: `${output}/bos-1280.png`, fullPage: true });
  });

  let captured;
  await check("create normalizes, persists and reports success", async () => {
    const posted = page.waitForRequest(
      (request) => request.method() === "POST" && request.url() === url,
    );
    await add("  Kablo   ve  Bağlantı ");
    const request = await posted;
    captured = {
      headers: await request.allHeaders(),
      body: request.postDataBuffer(),
    };
    await expect(notice).toContainText(
      "“Kablo ve Bağlantı” kategorisi eklendi",
    );
    await expect(notice).toBeFocused();
    await expect(newName).toHaveValue("");
    assert.deepEqual(await names(), ["Kablo ve Bağlantı"]);
    await page.reload();
    await expect(rename("Kablo ve Bağlantı")).toBeVisible();
  });
  await check("blank and invisible-character names are rejected", async () => {
    for (const [value, message] of [
      ["   ", "Kategori adını yazın"],
      ["Kab\u200blo", "görünmeyen"],
    ]) {
      await add(value);
      await expect(notice).toContainText(message);
      await expect(newName).toHaveAttribute("aria-invalid", "true");
    }
    assert.equal((await names()).length, 1);
  });
  await check(
    "over-long name bypassing the input limit is rejected",
    async () => {
      await newName.evaluate((input) => input.removeAttribute("maxlength"));
      await add("ş".repeat(101));
      await expect(notice).toContainText("en fazla 100 karakter");
      assert.equal((await names()).length, 1);
    },
  );
  await check("duplicates differing in Turkish case or spacing", async () => {
    await page.reload();
    await add("KABLO  VE BAĞLANTI");
    await expect(notice).toContainText("zaten var");
    await expect(newName).toHaveValue("KABLO  VE BAĞLANTI");
    await add("İçecek");
    await expect(notice).toContainText("“İçecek” kategorisi eklendi");
    await add("içecek");
    await expect(notice).toContainText("zaten var");
    assert.deepEqual(await names(), ["Kablo ve Bağlantı", "İçecek"]);
  });
  await check(
    "rename: success, own case change, duplicate refusal",
    async () => {
      await rename("İçecek").click();
      const field = page.getByLabel("“İçecek” için yeni ad");
      await expect(field).toBeFocused();
      await field.fill("kablo ve bağlantı");
      await page.getByRole("button", { name: "Kaydet" }).click();
      await expect(notice).toContainText("zaten var");
      await expect(field).toHaveValue("kablo ve bağlantı");
      await field.fill("Soğuk  İçecek");
      await page.getByRole("button", { name: "Kaydet" }).click();
      await expect(notice).toContainText("“Soğuk İçecek” olarak kaydedildi");
      await rename("Soğuk İçecek").click();
      await page.getByLabel("“Soğuk İçecek” için yeni ad").fill("SOĞUK İÇECEK");
      await page.getByRole("button", { name: "Kaydet" }).click();
      await expect(rename("SOĞUK İÇECEK")).toBeVisible();
      assert.deepEqual(await names(), ["Kablo ve Bağlantı", "SOĞUK İÇECEK"]);
    },
  );
  await check("delete asks first; cancel keeps, confirm deletes", async () => {
    await remove("SOĞUK İÇECEK").click();
    await expect(page.getByRole("button", { name: "Vazgeç" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(remove("SOĞUK İÇECEK")).toBeFocused();
    assert.equal((await names()).length, 2);
    await remove("SOĞUK İÇECEK").click();
    await page.getByRole("button", { name: "Evet, sil" }).click();
    await expect(notice).toContainText("Kategori silindi");
    assert.deepEqual(await names(), ["Kablo ve Bağlantı"]);
  });
  await check("category with a product cannot be deleted", async () => {
    const category = await idOf("Kablo ve Bağlantı");
    // Product arrives after the page was rendered, so the button is still open.
    await remove("Kablo ve Bağlantı").click();
    await admin.query(
      "insert into public.products(category_id, sku, name) values ($1, 'D5-1', 'D5 sentetik ürün')",
      [category],
    );
    await page.getByRole("button", { name: "Evet, sil" }).click();
    await expect(notice).toContainText("bağlı ürün var");
    await expect(page.getByText("1 bağlı ürün · Silinemez")).toBeVisible();
    await expect(remove("Kablo ve Bağlantı")).toBeDisabled();
    await admin.query(
      "update public.products set archived_at = now() where sku = 'D5-1'",
    );
    assert.equal(
      (
        await asApp(adminToken, "delete from public.categories where id = $1", [
          category,
        ])
      ).code,
      "23503",
    );
    const { rows } = await admin.query(
      "select category_id from public.products where sku = 'D5-1'",
    );
    assert.equal(rows[0].category_id, category);
  });
  await check("editing a category removed elsewhere is explained", async () => {
    await admin.query("insert into public.categories(name) values ('Geçici')");
    await page.reload();
    await rename("Geçici").click();
    await admin.query("delete from public.categories where name = 'Geçici'");
    await page.getByLabel("“Geçici” için yeni ad").fill("Başka");
    await page.getByRole("button", { name: "Kaydet" }).click();
    await expect(notice).toContainText("Kategori bulunamadı");
    assert.equal((await names()).length, 1);
  });

  // Replays the browser's own mutation request with different identities.
  const { cookie: adminCookie, ...replayHeaders } = Object.fromEntries(
    Object.entries(captured.headers).filter(
      ([key]) => !key.startsWith(":") && key !== "content-length",
    ),
  );
  const replay = (headers) =>
    fetch(url, {
      method: "POST",
      redirect: "manual",
      headers: { ...replayHeaders, ...headers },
      body: captured.body,
    });
  await check("direct mutation requests need a permitted session", async () => {
    await admin.query("delete from public.products where sku = 'D5-1'");
    await admin.query("delete from public.categories");
    await replay({});
    await replay({ cookie: outsiderCookie });
    await replay({ cookie: adminCookie, origin: "http://evil.example" });
    assert.deepEqual(await names(), []);
    await admin.query(
      "update public.allowed_users set is_active = false where user_id = $1",
      [identities[0]],
    );
    await replay({ cookie: adminCookie });
    assert.deepEqual(await names(), []);
    await admin.query(
      "update public.allowed_users set is_active = true where user_id = $1",
      [identities[0]],
    );
    // Positive control: the same request does work for the permitted admin.
    await replay({ cookie: adminCookie });
    assert.deepEqual(await names(), ["Kablo ve Bağlantı"]);
  });
  await check("PostgreSQL enforces roles without the application", async () => {
    const insert = "insert into public.categories(name) values ('Sızma')";
    const update = "update public.categories set name = 'Sızma'";
    for (const token of ["", outsiderToken]) {
      assert.equal((await asApp(token, insert)).code, "42501");
      assert.equal((await asApp(token, update)).rowCount, 0);
      assert.equal(
        (await asApp(token, "delete from public.categories")).rowCount,
        0,
      );
    }
    for (const sql of [
      "update public.categories set created_at = now()",
      "update public.categories set id = gen_random_uuid()",
      "insert into public.categories(id, name) values (gen_random_uuid(), 'x')",
      "truncate public.categories",
      "insert into public.products(category_id, sku, name, current_stock) select id, 'X', 'x', 5 from public.categories",
      "update public.products set current_stock = 5",
      "delete from public.products",
    ])
      assert.equal((await asApp(adminToken, sql)).code, "42501", sql);
    for (const name of ["", " x", "a  b", "a\tb", "C\u0327evre"])
      assert.equal(
        (
          await asApp(
            adminToken,
            "insert into public.categories(name) values ($1)",
            [name],
          )
        ).code,
        "23514",
      );
    assert.deepEqual(await names(), ["Kablo ve Bağlantı"]);
  });
  await check("two simultaneous equal names create one category", async () => {
    const results = await Promise.all(
      ["Işık", "IŞIK"].map((name) =>
        asApp(adminToken, "insert into public.categories(name) values ($1)", [
          name,
        ]),
      ),
    );
    assert.deepEqual(results.map((result) => result.code ?? "ok").sort(), [
      "23505",
      "ok",
    ]);
  });
  await check("loading state and locked form while saving", async () => {
    const lock = await admin.connect();
    try {
      await page.goto(`${config.origin}/urunler`);
      await lock.query("begin");
      await lock.query("lock table public.categories in access exclusive mode");
      await page.getByRole("link", { name: "Kategorileri yönet" }).click();
      await expect(page.getByText("Sayfa yükleniyor")).toBeVisible();
      await expect(
        page.getByRole("navigation", { name: "Ana gezinme" }),
      ).toBeVisible();
      await lock.query("rollback");
      await expect(addButton).toBeVisible();
      await lock.query("begin");
      await lock.query("lock table public.categories in exclusive mode");
      await add("Depolama");
      await expect(
        page.getByRole("button", { name: "Kaydediliyor…" }),
      ).toBeDisabled();
      await expect(newName).toBeDisabled();
      await lock.query("rollback");
      await expect(notice).toContainText("“Depolama” kategorisi eklendi");
    } finally {
      await lock.query("rollback");
      lock.release();
    }
  });
  await check(
    "read failure shows an error inside the app and recovers",
    async () => {
      await admin.query(
        "revoke select on public.categories from authenticated",
      );
      try {
        await page.goto(url);
        await expect(page.getByText("Sayfa açılamadı")).toBeVisible();
        await expect(
          page.getByRole("navigation", { name: "Ana gezinme" }),
        ).toBeVisible();
      } finally {
        await admin.query("grant select on public.categories to authenticated");
      }
      await page.goto(url);
      await expect(addButton).toBeVisible();
    },
  );
  await check("keyboard-only add and layout at four widths", async () => {
    await newName.focus();
    await page.keyboard.type("Ses ve Görüntü");
    await page.keyboard.press("Tab");
    await expect(addButton).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(notice).toContainText("“Ses ve Görüntü” kategorisi eklendi");
    // Longest allowed unbroken name must not widen the page.
    await admin.query("insert into public.categories(name) values ($1)", [
      "Ğ".repeat(100),
    ]);
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(url);
      const fits = () =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      assert.ok(await fits());
      await rename("Işık").or(rename("IŞIK")).click();
      assert.ok(await fits());
      await page.getByRole("button", { name: "Vazgeç" }).click();
      await remove("Depolama").click();
      assert.ok(await fits());
      if (width === 1440 || width === 320)
        await page.screenshot({
          path: `${output}/kategoriler-${width}.png`,
          fullPage: true,
        });
    }
  });
  await check("no browser exceptions or external requests", async () => {
    // The deliberate read failure is rendered by the error boundary.
    assert.deepEqual(errors, []);
    assert.equal(external.size, 0);
  });
} catch (error) {
  failure = { check: currentCheck, error: error.code ?? error.name };
  // Assertion text can include tokens; only local synthetic UI text is shown.
  console.error(`FAIL ${currentCheck}: ${failure.error}`);
  if (process.env.STOCKMIND_TEST_DEBUG) console.error(error.message);
  process.exitCode = 1;
} finally {
  await browser?.close();
  if (started) {
    await admin.query("grant select on public.categories to authenticated");
    await admin.query("delete from public.products");
    await admin.query("delete from public.categories");
    for (const id of identities) {
      await admin.query("delete from public.allowed_users where user_id = $1", [
        id,
      ]);
      await admin.query("delete from auth.users where id = $1", [id]);
      await admin.query('delete from stockmind_auth."user" where id = $1', [
        id,
      ]);
    }
    await admin.query('delete from stockmind_auth."rateLimit"');
  }
  const evidence = {
    checkedAt: new Date().toISOString(),
    scope: "local production build and real PostgreSQL, separate Test cluster",
    node: process.version,
    browser: browser?.version(),
    database: `PostgreSQL 17.12 / loopback:${config.database.port}`,
    checks,
    failure: failure ?? null,
    notRun: ["Supabase/remote DB", "screen readers", "browsers besides Edge"],
  };
  await writeFile(
    `${output}/sonuclar.json`,
    `${JSON.stringify(evidence, null, 2)}\n`,
  );
  await Promise.all([admin.end(), app.end()]);
}
