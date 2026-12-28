import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { Pool } from "pg";
import { localConfig, localTarget } from "../src/lib/local/config.ts";
import { adminPool, createIdentity, provisioner } from "./lib/local-admin.mjs";

// T03-T04, archiving and product permissions against real Next.js/PostgreSQL
// in the separate Test cluster. Credentials and cookies never enter evidence.
assert.equal(localTarget().name, "test", "Run through scripts/local-test.ps1.");
const config = localConfig();
const admin = await adminPool();
const app = new Pool({ ...config.database, ...config.app, max: 2 });
const output = "test-results/faz-6";
await mkdir(output, { recursive: true });
const listUrl = `${config.origin}/urunler`;
const newUrl = `${listUrl}/yeni`;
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
async function product(sku) {
  const { rows } = await admin.query(
    `select p.*, c.name as category from public.products p
     join public.categories c on c.id = p.category_id where sku = $1`,
    [sku],
  );
  return rows[0];
}
async function count(table = "products") {
  const { rows } = await admin.query(
    `select count(*)::integer as n from public.${table}`,
  );
  return rows[0].n;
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
    return { code: error.code, constraint: error.constraint };
  } finally {
    client.release();
  }
}

try {
  await check("empty separate Test database", async () => {
    assert.equal(config.database.port, 54330);
    const { rows } = await admin.query(`select
      (select count(*) from public.allowed_users) + (select count(*) from public.categories) +
      (select count(*) from public.products) + (select count(*) from public.stock_movements) +
      (select count(*) from stockmind_auth."user") as count`);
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
  const field = {
    name: page.getByLabel("Ürün adı"),
    sku: page.getByLabel("Ürün kodu (SKU)"),
    category: page.getByLabel("Kategori", { exact: true }),
    minimum: page.getByLabel("Minimum stok (adet)"),
    lead: page.getByLabel("Tedarik süresi (gün)"),
    safety: page.getByLabel("Güvenlik süresi (gün)"),
  };
  const save = page.getByRole("button", { name: /^(Kaydet|Değişiklikleri)/ });
  const notice = page.locator("#urun-sonuc");
  const archiveNotice = page.locator("#arsiv-sonuc");
  const row = (name) => page.getByRole("row").filter({ hasText: name });
  const problem = (control) =>
    control.locator("xpath=..").locator(".field-error");
  async function fill(values) {
    const { category, ...texts } = values;
    for (const [key, value] of Object.entries(texts))
      await field[key].fill(value);
    if (category !== undefined)
      await field.category.selectOption(category && { label: category });
  }
  const mouse = {
    name: "  Kablosuz   Mouse ",
    sku: " sm-1001 ",
    category: "Çevre Birimleri",
    minimum: "15",
    lead: "7",
    safety: "3",
  };

  await check("anonymous visits go to login", async () => {
    for (const path of [listUrl, newUrl, `${listUrl}/${randomUUID()}`]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/giris/);
    }
  });
  await page.getByLabel("E-posta adresi").fill(email);
  await page.getByLabel("Şifre", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Giriş yap", exact: true }).click();
  await expect(page).toHaveURL(`${config.origin}/`);
  const tokenOf = async (id) =>
    (
      await admin.query(
        'select token from stockmind_auth.session where "userId" = $1',
        [id],
      )
    ).rows[0].token;
  const adminToken = await tokenOf(identities[0]);
  const outsiderToken = await tokenOf(identities[1]);

  await check("empty list, and a category is required first", async () => {
    await page.goto(listUrl);
    await expect(page.getByText("Henüz ürün yok")).toBeVisible();
    await page.getByRole("link", { name: "Yeni ürün ekle" }).click();
    await expect(page.getByText("Önce bir kategori ekleyin")).toBeVisible();
    await expect(save).toHaveCount(0);
    await admin.query(
      "insert into public.categories(name) values ('Çevre Birimleri'), ('Kablo ve Bağlantı')",
    );
  });

  let created;
  await check("create normalizes, persists and starts at zero", async () => {
    await page.goto(newUrl);
    await fill(mouse);
    const posted = page.waitForRequest(
      (request) => request.method() === "POST" && request.url() === newUrl,
    );
    await save.click();
    const request = await posted;
    created = {
      headers: await request.allHeaders(),
      body: request.postDataBuffer(),
    };
    await expect(page).toHaveURL(/\/urunler\?eklenen=/);
    const added = page.locator("#urun-eklendi");
    await expect(added).toContainText("“Kablosuz Mouse” (SM-1001) eklendi");
    await expect(added).toBeFocused();
    await expect(row("SM-1001")).toContainText("0 adet");
    await expect(row("SM-1001")).toContainText("15 adet");
    const saved = await product("SM-1001");
    assert.equal(saved.name, "Kablosuz Mouse");
    assert.equal(saved.category, "Çevre Birimleri");
    assert.deepEqual(
      [
        saved.minimum_stock,
        saved.lead_time_days,
        saved.safety_days,
        saved.current_stock,
        saved.archived_at,
      ],
      ["15", "7", "3", "0", null],
    );
  });
  await check("T04 every empty field is explained beside it", async () => {
    await page.goto(newUrl);
    await save.click();
    await expect(notice).toContainText("İşaretli alanları düzeltin");
    for (const control of Object.values(field)) {
      await expect(control).toHaveAttribute("aria-invalid", "true");
      await expect(problem(control)).toBeVisible();
    }
    await expect(field.name).toBeFocused();
    assert.equal(await count(), 1);
  });
  await check("T04 invalid numbers and names are rejected", async () => {
    await fill({ ...mouse, sku: "SM-1002", name: "   " });
    await save.click();
    await expect(problem(field.name)).toContainText("Ürün adını yazın");
    // Entered values, including the selected category, survive a refusal.
    await expect(field.sku).toHaveValue("SM-1002");
    await expect(field.category.locator("option:checked")).toHaveText(
      "Çevre Birimleri",
    );
    await fill({ name: "Klavye", minimum: "-5", lead: "1,5", safety: "1e3" });
    await save.click();
    await expect(problem(field.minimum)).toContainText("Negatif değer");
    await expect(problem(field.lead)).toContainText("pozitif tam sayı");
    await expect(problem(field.safety)).toContainText("pozitif tam sayı");
    await expect(problem(field.name)).toHaveCount(0);
    await expect(field.minimum).toBeFocused();
    await expect(field.minimum).toHaveValue("-5");
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({
      path: `${output}/form-hata-1280.png`,
      fullPage: true,
    });
    await fill({ minimum: "2147483648", lead: "1.000", safety: "0" });
    await save.click();
    await expect(problem(field.minimum)).toContainText("2.147.483.647");
    await expect(problem(field.lead)).toBeVisible();
    await field.name.evaluate((input) => input.removeAttribute("maxlength"));
    await fill({ name: "ş".repeat(201), minimum: "1", lead: "1" });
    await save.click();
    await expect(problem(field.name)).toContainText("en fazla 200 karakter");
    assert.equal(await count(), 1);
  });
  await check("T03 same SKU in another form is refused", async () => {
    await fill({ name: "Klavye" });
    for (const sku of ["SM-1001", "sm-1001", "  Sm-1001  "]) {
      await fill({ sku });
      await save.click();
      await expect(problem(field.sku)).toContainText(
        "SM-1001 kodu başka bir üründe",
      );
      await expect(field.sku).toHaveValue(sku);
      await expect(field.sku).toBeEnabled();
    }
    for (const sku of ["SM 1001", "ışık-1", "-A"]) {
      await fill({ sku });
      await save.click();
      await expect(problem(field.sku)).toContainText("Türkçe harf kullanmayın");
    }
    assert.equal(await count(), 1);
    await fill({ sku: "mini-1" });
    await save.click();
    await expect(page.locator("#urun-eklendi")).toContainText("(MINI-1)");
  });
  await check("category deleted while the form is open", async () => {
    await admin.query("insert into public.categories(name) values ('Geçici')");
    await page.goto(newUrl);
    await fill({ ...mouse, sku: "SM-9", category: "Geçici" });
    await admin.query("delete from public.categories where name = 'Geçici'");
    await save.click();
    await expect(problem(field.category)).toContainText("kategori silinmiş");
    assert.equal(await product("SM-9"), undefined);
  });

  const editUrl = `${listUrl}/${(await product("SM-1001")).id}`;
  await check("edit saves changes and refuses another SKU", async () => {
    await page.goto(listUrl);
    await page
      .getByRole("link", { name: "Kablosuz Mouse (SM-1001) ürününü düzenle" })
      .click();
    await expect(page).toHaveURL(editUrl);
    await expect(field.category.locator("option:checked")).toHaveText(
      "Çevre Birimleri",
    );
    await fill({ sku: "MINI-1" });
    await save.click();
    await expect(problem(field.sku)).toContainText("başka bir üründe");
    await fill({
      name: "Kablosuz Mouse Pro",
      sku: "sm-1001p",
      category: "Kablo ve Bağlantı",
      minimum: "0",
    });
    await save.click();
    await expect(notice).toContainText(
      "“Kablosuz Mouse Pro” (SM-1001P) kaydedildi",
    );
    await expect(notice).toBeFocused();
    await expect(field.sku).toHaveValue("SM-1001P");
    await expect(field.category.locator("option:checked")).toHaveText(
      "Kablo ve Bağlantı",
    );
    const saved = await product("SM-1001P");
    assert.equal(saved.category, "Kablo ve Bağlantı");
    assert.equal(saved.minimum_stock, "0");
    assert.equal(await count(), 2);
  });
  await check(
    "stock is not a form field and extra data is ignored",
    async () => {
      await expect(page.getByText("Salt okunur.")).toBeVisible();
      await expect(page.getByLabel(/mevcut stok/i)).toHaveCount(0);
      await page.evaluate(() => {
        for (const name of ["currentStock", "current_stock"]) {
          const input = document.createElement("input");
          input.type = "hidden";
          input.name = name;
          input.value = "999";
          document.querySelector("form[aria-busy].page-stack").append(input);
        }
      });
      await save.click();
      await expect(notice).toContainText("kaydedildi");
      assert.equal((await product("SM-1001P")).current_stock, "0");
    },
  );

  // Fixture: D7 will create movements; here the trusted DB admin inserts one.
  const productId = (await product("SM-1001P")).id;
  const movement = `insert into public.stock_movements
    (request_id, product_id, created_by, movement_type, quantity)
    values (gen_random_uuid(), $1, $2, $3, 20)`;
  await admin.query(movement, [productId, identities[0], "opening"]);
  await admin.query(
    "update public.products set current_stock = 20 where id = $1",
    [productId],
  );
  const history = async () =>
    (await admin.query("select * from public.stock_movements order by id"))
      .rows;
  const before = await history();

  await check("archive keeps stock and history, blocks movements", async () => {
    await page.goto(editUrl);
    await page.getByRole("button", { name: "Arşivle" }).click();
    await expect(archiveNotice).toContainText("Ürün arşivlendi");
    await expect(archiveNotice).toBeFocused();
    const saved = await product("SM-1001P");
    assert.ok(saved.archived_at instanceof Date);
    assert.equal(saved.current_stock, "20");
    assert.deepEqual(await history(), before);
    // Even the database owner cannot add a movement to an archived product.
    await assert.rejects(
      admin.query(movement, [productId, identities[0], "in"]),
      {
        code: "23514",
        constraint: "stock_movements_product_active",
      },
    );
    await assert.rejects(
      admin.query("delete from public.products where id = $1", [productId]),
      { code: "23503" },
    );
    assert.deepEqual(await history(), before);
    await page.goto(listUrl);
    await expect(page.getByText("1 etkin ürün · 1 arşivde")).toBeVisible();
    await expect(page.getByRole("row").last()).toContainText("Arşivlendi");
    await expect(page.getByRole("row").last()).toContainText("20 adet");
  });
  await check("archived SKU stays reserved", async () => {
    await page.goto(newUrl);
    await fill({ ...mouse, sku: "sm-1001p" });
    await save.click();
    await expect(problem(field.sku)).toContainText("Arşivdeki ürünlerin kodu");
  });
  await check(
    "restore reactivates; repeated archive keeps its time",
    async () => {
      await page.goto(editUrl);
      await page.getByRole("button", { name: "Arşivden çıkar" }).click();
      await expect(archiveNotice).toContainText("arşivden çıkarıldı");
      assert.equal((await product("SM-1001P")).archived_at, null);
      // A second window still showing the old state repeats the request.
      const second = await context.newPage();
      await second.goto(editUrl);
      await page.getByRole("button", { name: "Arşivle" }).click();
      await expect(archiveNotice).toContainText("Ürün arşivlendi");
      const { archived_at: first } = await product("SM-1001P");
      await second.getByRole("button", { name: "Arşivle" }).click();
      await expect(second.locator("#arsiv-sonuc")).toContainText("arşivlendi");
      await second.close();
      assert.deepEqual((await product("SM-1001P")).archived_at, first);
      await page.getByRole("button", { name: "Arşivden çıkar" }).click();
      await expect(archiveNotice).toContainText("arşivden çıkarıldı");
    },
  );
  await check(
    "movement waits for a simultaneous archive, then fails",
    async () => {
      const archiving = await admin.connect();
      try {
        await archiving.query("begin");
        await archiving.query(
          "update public.products set archived_at = now() where id = $1",
          [productId],
        );
        const outcome = admin
          .query(movement, [productId, identities[0], "in"])
          .then(
            () => "inserted",
            (error) => error.constraint,
          );
        const waiting = async () =>
          (
            await archiving.query(
              "select 1 from pg_locks where not granted and pid <> pg_backend_pid()",
            )
          ).rowCount;
        const deadline = Date.now() + 5000;
        while (!(await waiting())) {
          assert.ok(Date.now() < deadline, "Movement did not wait.");
          await new Promise((resolve) => setTimeout(resolve, 25));
        }
        await archiving.query("commit");
        assert.equal(await outcome, "stock_movements_product_active");
      } finally {
        await archiving.query("rollback");
        archiving.release();
      }
      assert.deepEqual(await history(), before);
      await admin.query(
        "update public.products set archived_at = null where id = $1",
        [productId],
      );
    },
  );

  // Replays the browser's own create request with different identities.
  const { cookie: adminCookie, ...replayHeaders } = Object.fromEntries(
    Object.entries(created.headers).filter(
      ([key]) => !key.startsWith(":") && key !== "content-length",
    ),
  );
  const replay = (headers) =>
    fetch(newUrl, {
      method: "POST",
      redirect: "manual",
      headers: { ...replayHeaders, ...headers },
      body: created.body,
    });
  const permit = (active) =>
    admin.query(
      "update public.allowed_users set is_active = $2 where user_id = $1",
      [identities[0], active],
    );
  await check("direct create requests need a permitted session", async () => {
    await replay({});
    await replay({ cookie: outsiderCookie });
    await replay({ cookie: adminCookie, origin: "http://evil.example" });
    await permit(false);
    await replay({ cookie: adminCookie });
    await permit(true);
    assert.equal(await product("SM-1001"), undefined);
    // Positive control: the same request does work for the permitted admin.
    await replay({ cookie: adminCookie });
    assert.equal((await product("SM-1001")).name, "Kablosuz Mouse");
    // Sending it twice does not create a second product.
    await replay({ cookie: adminCookie });
    assert.equal(await count(), 3);
  });
  await check("archive and edit stop when permission is removed", async () => {
    for (const button of ["Arşivle", "Değişiklikleri kaydet"]) {
      await page.goto(editUrl);
      await fill({ name: "Sızma" });
      await permit(false);
      await page.getByRole("button", { name: button }).click();
      await expect(page).toHaveURL(/\/giris/);
      await permit(true);
    }
    const saved = await product("SM-1001P");
    assert.equal(saved.archived_at, null);
    assert.equal(saved.name, "Kablosuz Mouse Pro");
  });
  await check("PostgreSQL enforces product roles and rules", async () => {
    const insert = `insert into public.products(category_id, sku, name)
      select id, 'SIZMA', 'Sızma' from public.categories limit 1`;
    for (const token of ["", outsiderToken]) {
      // No visible category row either, so also try a known category id.
      assert.equal((await asApp(token, insert)).rowCount, 0);
      const { category_id } = await product("SM-1001");
      assert.equal(
        (
          await asApp(
            token,
            "insert into public.products(category_id, sku, name) values ($1, 'SIZMA', 'Sızma')",
            [category_id],
          )
        ).code,
        "42501",
      );
      for (const change of ["name = 'Sızma'", "archived_at = now()"])
        assert.equal(
          (await asApp(token, `update public.products set ${change}`)).rowCount,
          0,
        );
    }
    for (const sql of [
      "update public.products set current_stock = 5",
      "update public.products set tracking_started_at = now()",
      "update public.products set created_at = now()",
      "update public.products set id = gen_random_uuid()",
      "delete from public.products",
      "truncate public.products",
      "insert into public.products(category_id, sku, name, current_stock) select id, 'X', 'x', 5 from public.categories limit 1",
      "insert into public.stock_movements(request_id, product_id, created_by, movement_type, quantity) select gen_random_uuid(), id, gen_random_uuid(), 'in', 5 from public.products limit 1",
      "select public.reject_archived_product_movement()",
    ])
      assert.equal((await asApp(adminToken, sql)).code, "42501", sql);
    for (const change of [
      "name = ''",
      "name = 'a  b'",
      "name = E'C\\u0327evre'",
      "sku = 'sm-5'",
      "sku = ' SM-5'",
      "minimum_stock = -1",
      "minimum_stock = 1.5",
      "minimum_stock = 'NaN'",
      "lead_time_days = -1",
      "safety_days = 0.5",
    ])
      assert.equal(
        (
          await asApp(
            adminToken,
            `update public.products set ${change} where sku = 'SM-1001'`,
          )
        ).code,
        "23514",
        change,
      );
    assert.equal(
      (
        await asApp(
          adminToken,
          "update public.products set sku = 'MINI-1' where sku = 'SM-1001'",
        )
      ).code,
      "23505",
    );
    assert.equal(await count(), 3);
    assert.deepEqual(await history(), before);
  });
  await check("two simultaneous equal SKUs create one product", async () => {
    const { category_id } = await product("SM-1001");
    const results = await Promise.all(
      ["Bir", "İki"].map((name) =>
        asApp(
          adminToken,
          "insert into public.products(category_id, sku, name) values ($1, 'ES-1', $2)",
          [category_id, name],
        ),
      ),
    );
    assert.deepEqual(results.map((result) => result.code ?? "ok").sort(), [
      "23505",
      "ok",
    ]);
  });
  await check("unknown or malformed product address", async () => {
    for (const id of [randomUUID(), "abc"]) {
      await page.goto(`${listUrl}/${id}`);
      await expect(page.getByText("Ürün bulunamadı")).toBeVisible();
      await expect(
        page.getByRole("navigation", { name: "Ana gezinme" }),
      ).toBeVisible();
    }
    // An address that names no stored product must not claim success.
    await page.goto(`${listUrl}?eklenen=${randomUUID()}`);
    await expect(row("SM-1001P")).toBeVisible();
    await expect(page.locator("#urun-eklendi")).toHaveCount(0);
  });
  await check("loading state and locked form while saving", async () => {
    const lock = await admin.connect();
    try {
      await page.goto(`${config.origin}/hareketler`);
      await lock.query("begin");
      await lock.query("lock table public.products in access exclusive mode");
      await page
        .getByRole("navigation", { name: "Ana gezinme" })
        .getByRole("link", { name: "Ürünler" })
        .click();
      // The page itself is ready; only the list still waits (D10).
      await expect(page.getByText("Liste yükleniyor…")).toBeVisible();
      await lock.query("rollback");
      await expect(row("SM-1001P")).toBeVisible();
      await page.goto(newUrl);
      await fill({ ...mouse, sku: "SM-1003" });
      await lock.query("begin");
      await lock.query("lock table public.products in exclusive mode");
      await save.click();
      await expect(
        page.getByRole("button", { name: "Kaydediliyor…" }),
      ).toBeDisabled();
      await expect(field.name).toBeDisabled();
      await lock.query("rollback");
      await expect(page.locator("#urun-eklendi")).toContainText("SM-1003");
    } finally {
      await lock.query("rollback");
      lock.release();
    }
  });
  await check("read failure shows an error and recovers", async () => {
    await admin.query("revoke select on public.products from authenticated");
    try {
      await page.goto(listUrl);
      await expect(page.getByText("Sayfa açılamadı")).toBeVisible();
    } finally {
      await admin.query("grant select on public.products to authenticated");
    }
    await page.goto(listUrl);
    await expect(row("SM-1001P")).toBeVisible();
  });
  await check("keyboard-only create", async () => {
    await page.goto(newUrl);
    // focus() does nothing while the streamed page is still hidden.
    await expect(field.name).toBeVisible();
    await field.name.focus();
    await page.keyboard.type("USB-C Kablo");
    await page.keyboard.press("Tab");
    await page.keyboard.type("sm-1004");
    await page.keyboard.press("Tab");
    await expect(field.category).toBeFocused();
    await page.keyboard.type("Kablo");
    for (const value of ["50", "5", "2"]) {
      await page.keyboard.press("Tab");
      await page.keyboard.type(value);
    }
    await page.keyboard.press("Enter");
    await expect(page.locator("#urun-eklendi")).toContainText("SM-1004");
    const saved = await product("SM-1004");
    assert.equal(saved.category, "Kablo ve Bağlantı");
    assert.equal(saved.minimum_stock, "50");
  });
  await check("layout at four widths, including longest names", async () => {
    // Measure the finished page, not the streamed loading state.
    const open = async (path, title) => {
      await page.goto(path);
      await expect(
        page.getByRole("heading", { level: 1, name: title, exact: true }),
      ).toBeVisible();
      await expect(page.getByText("Sayfa yükleniyor")).toHaveCount(0);
    };
    await admin.query(
      "update public.products set archived_at = now() where sku = 'MINI-1'",
    );
    for (const width of [1440, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await open(listUrl, "Ürünler");
      await page.screenshot({
        path: `${output}/urunler-${width}.png`,
        fullPage: true,
      });
      await open(editUrl, "Ürünü düzenle");
      await page.screenshot({
        path: `${output}/urun-duzenle-${width}.png`,
        fullPage: true,
      });
    }
    await admin.query(
      "update public.categories set name = $1 where name = 'Kablo ve Bağlantı'",
      ["Ğ".repeat(100)],
    );
    await admin.query(
      `update public.products set name = $1, sku = $2,
         minimum_stock = 2147483647 where id = $3`,
      ["Ş".repeat(200), "W".repeat(64), productId],
    );
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      for (const [path, title] of [
        [listUrl, "Ürünler"],
        [editUrl, "Ürünü düzenle"],
        [newUrl, "Yeni ürün"],
      ]) {
        await open(path, title);
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          `${width} ${path}`,
        );
      }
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
    await admin.query("grant select on public.products to authenticated");
    // History is immutable by trigger. Only this Test cluster's superuser may
    // bypass that, for this one transaction, to remove its own fixtures.
    const client = await admin.connect();
    await client.query("begin");
    await client.query("set local session_replication_role = replica");
    await client.query("delete from public.stock_movements");
    await client.query("commit");
    client.release();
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
    notRun: [
      "Stock movement screens (D7-D9); movements here are DB fixtures",
      "Supabase/remote DB",
      "screen readers",
      "browsers besides Edge",
    ],
  };
  await writeFile(
    `${output}/sonuclar.json`,
    `${JSON.stringify(evidence, null, 2)}\n`,
  );
  await Promise.all([admin.end(), app.end()]);
}
