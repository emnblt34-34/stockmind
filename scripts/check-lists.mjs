import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { Pool } from "pg";
import { localConfig, localTarget } from "../src/lib/local/config.ts";
import { adminPool, createIdentity, provisioner } from "./lib/local-admin.mjs";

// D10, T12: search, filters, day limits and paging against real
// Next.js/PostgreSQL in the separate Test cluster. Expected rows are worked out
// here from plain table dumps, not with the application's own query.
// Credentials and cookies never enter evidence.
assert.equal(localTarget().name, "test", "Run through scripts/local-test.ps1.");
const config = localConfig();
const admin = await adminPool();
const app = new Pool({ ...config.database, ...config.app, max: 2 });
const output = "test-results/faz-10";
await mkdir(output, { recursive: true });
const productsUrl = `${config.origin}/urunler`;
const movementsUrl = `${config.origin}/hareketler`;
const PAGE = 25;
const checks = [];
const measurements = {};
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
const address = (url, params) => `${url}?${new URLSearchParams(params)}`;
const chunk = (items) =>
  Array.from({ length: Math.ceil(items.length / PAGE) }, (_, i) =>
    items.slice(i * PAGE, (i + 1) * PAGE),
  );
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
    return { rowCount: result.rowCount, row: result.rows[0] };
  } catch (error) {
    await client.query("rollback");
    return { code: error.code };
  } finally {
    client.release();
  }
}
async function addCategory(name) {
  const { rows } = await admin.query(
    "insert into public.categories(name) values ($1) returning id",
    [name],
  );
  return rows[0].id;
}
async function addProduct(category, sku, name, stock, minimum, archived) {
  const { rows } = await admin.query(
    `insert into public.products
       (category_id, sku, name, current_stock, minimum_stock, archived_at)
     values ($1, $2, $3, $4, $5, case when $6 then now() end) returning id`,
    [category, sku, name, stock, minimum, archived === true],
  );
  return rows[0].id;
}
// Fixture with a chosen time; the application itself can only record "now".
async function addMovement(product, type, quantity, at, reason = null) {
  await admin.query(
    `insert into public.stock_movements (request_id, product_id, created_by,
       movement_type, quantity, reason, occurred_at, created_at)
     values (gen_random_uuid(), $1, $2, $3, $4, $5, $6, now())`,
    [product, identities[0], type, quantity, reason, at],
  );
}
const sign = (type) => (["out", "adjustment_out"].includes(type) ? -1 : 1);
// Every movement, newest first, with the stock added up from the beginning.
async function allMovements() {
  const { rows } = await admin.query(
    `select m.id, m.product_id, p.sku, m.movement_type as type,
       m.quantity::integer as quantity,
       to_char(m.occurred_at at time zone 'Europe/Istanbul', 'YYYY-MM-DD') as day
     from public.stock_movements m join public.products p on p.id = m.product_id
     order by m.occurred_at, m.id`,
  );
  const stock = new Map();
  for (const row of rows) {
    const before = stock.get(row.product_id) ?? 0;
    const after = before + sign(row.type) * row.quantity;
    stock.set(row.product_id, after);
    row.text = `${row.sku}|${before.toLocaleString("tr-TR")} → ${after.toLocaleString("tr-TR")} adet`;
  }
  return rows.reverse();
}
const texts = (rows) => rows.map((row) => row.text);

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
  // A computer far from Türkiye: day limits must not follow its clock.
  const context = await browser.newContext({
    locale: "tr-TR",
    timezoneId: "America/New_York",
  });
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
  await page.goto(productsUrl);
  await page.getByLabel("E-posta adresi").fill(email);
  await page.getByLabel("Şifre", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Giriş yap", exact: true }).click();
  await expect(page).toHaveURL(`${config.origin}/`);
  const adminCookie = (await context.cookies())
    .map(({ name, value }) => `${name}=${value}`)
    .join("; ");
  const tokenOf = async (id) =>
    (
      await admin.query(
        'select token from stockmind_auth.session where "userId" = $1',
        [id],
      )
    ).rows[0].token;
  const adminToken = await tokenOf(identities[0]);
  const outsiderToken = await tokenOf(identities[1]);

  const rows = page.locator(".data-table tbody tr");
  const summary = page.locator(".list-summary");
  const chips = page.locator(".active-filters li");
  const position = page.locator(".pagination p");
  const filterButton = page.getByRole("button", { name: "Filtrele" });
  const clear = page.getByRole("link", { name: "Filtreleri temizle" });
  const next = page.getByRole("link", { name: "Sonraki" });
  const settled = page.locator(".list-summary, .empty-state, .notice-error");
  const open = async (url) => {
    await page.goto(url);
    await expect(settled.first()).toBeVisible();
    await expect(page.getByText("Liste yükleniyor…")).toHaveCount(0);
  };
  const skus = () =>
    rows.evaluateAll((all) =>
      all.map((row) => row.querySelector(".sku").textContent),
    );
  // A movement row as "SKU|before → after adet".
  const shown = () =>
    rows.evaluateAll((all) =>
      all.map(
        (row) =>
          `${row.querySelector(".sku").textContent}|${row.querySelector(".number .muted").textContent}`,
      ),
    );
  // Follows "Sonraki" from the open page to the last one.
  async function walk(read, pages) {
    const result = [];
    for (let number = 1; number <= pages; number++) {
      await expect(position).toContainText(`Sayfa ${number} / ${pages}`);
      result.push(await read());
      if (number < pages) await next.click();
    }
    await expect(next).toHaveCount(0);
    return result;
  }
  async function shot(name) {
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `${output}/${name}.png`, fullPage: true });
  }

  const devices = await addCategory("Çevre Birimleri");
  const cables = await addCategory("Kablo ve Bağlantı");
  const mouse = await addProduct(devices, "SM-1001", "Kablosuz Mouse", 20, 15);
  await addProduct(devices, "SM-1002", "Mekanik Klavye", 15, 20);
  await addProduct(cables, "SM-1003", "USB-C Kablo", 50, 50);
  const headset = await addProduct(
    devices,
    "SM-1004",
    "Bluetooth Kulaklık",
    28,
    15,
  );
  await addProduct(devices, "MINI-1", "MINI Işık", 0, 0);
  await addProduct(cables, "SM-1006", "Şarj İstasyonu %50_x", 51, 50);
  const old = await addProduct(cables, "SM-0912", "VGA Kablosu", 0, 5, true);

  await check("products: search by name or SKU, Turkish letters", async () => {
    for (const [search, expected] of [
      ["", "SM-1004 SM-1001 SM-1002 MINI-1 SM-1006 SM-1003 SM-0912"],
      ["kablo", "SM-1001 SM-1003 SM-0912"],
      ["KABLO", "SM-1001 SM-1003 SM-0912"],
      ["  kablosuz   mouse ", "SM-1001"],
      ["kulaklik", "SM-1004"],
      ["KULAKLIK", "SM-1004"],
      ["mini", "MINI-1"],
      ["MİNİ", "MINI-1"],
      ["ışık", "MINI-1"],
      ["ISIK", "MINI-1"],
      ["şarj istasyonu", "SM-1006"],
      ["sarj ISTASYONU", "SM-1006"],
      ["sm-100", "SM-1004 SM-1001 SM-1002 SM-1006 SM-1003"],
      ["1003", "SM-1003"],
      // Characters with a meaning in LIKE or SQL are ordinary text here.
      ["%", "SM-1006"],
      ["_", "SM-1006"],
      ["m%s", ""],
      ["' or 1=1 --", ""],
      ["<b>x</b>", ""],
      ["\\", ""],
    ]) {
      await open(address(productsUrl, { ara: search }));
      assert.equal((await skus()).join(" "), expected, search);
      if (!expected) {
        await expect(page.getByText("Sonuç bulunamadı")).toBeVisible();
        await expect(chips).toHaveText([`Arama: “${search}”`]);
      }
    }
  });
  await check("products: category and critical stock", async () => {
    for (const [params, expected, count] of [
      [{ kategori: devices }, "SM-1004 SM-1001 SM-1002 MINI-1", "4 etkin ürün"],
      [
        { kategori: cables },
        "SM-1006 SM-1003 SM-0912",
        "2 etkin ürün · 1 arşivde",
      ],
      // T15: equal to the minimum counts; an archived product does not.
      [{ stok: "kritik" }, "SM-1002 MINI-1 SM-1003", "3 etkin ürün"],
      [{ stok: "kritik", kategori: cables }, "SM-1003", "1 etkin ürün"],
      [
        { stok: "kritik", kategori: devices, ara: "klavye" },
        "SM-1002",
        "1 etkin ürün",
      ],
      [{ stok: "kritik", kategori: devices, ara: "mouse" }, "", "0 etkin ürün"],
    ]) {
      await open(address(productsUrl, params));
      assert.equal((await skus()).join(" "), expected, JSON.stringify(params));
      await expect(summary.getByText(count, { exact: true })).toBeVisible();
      await expect(chips).toHaveCount(Object.keys(params).length);
    }
    await open(productsUrl);
    const badge = (sku) => rows.filter({ hasText: sku }).locator(".badge");
    await expect(badge("SM-1001")).toHaveText("Yeterli stok");
    await expect(badge("SM-1003")).toHaveText("Kritik stok");
    await expect(badge("SM-1006")).toHaveText("Yeterli stok");
    await expect(badge("SM-0912")).toHaveText("Arşivlendi");
  });
  await check("products: keyboard filter, clear and back button", async () => {
    await open(productsUrl);
    await expect(clear).toHaveCount(0);
    await expect(chips).toHaveCount(0);
    const search = page.getByLabel("Ürün adı veya SKU");
    const category = page.getByLabel("Kategori");
    const state = page.getByLabel("Stok durumu");
    await search.focus();
    await page.keyboard.type("klavye");
    await page.keyboard.press("Tab");
    await expect(category).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(category).toHaveValue(devices);
    await page.keyboard.press("Tab");
    await expect(state).toBeFocused();
    await page.keyboard.type("Kritik");
    await page.keyboard.press("Tab");
    await expect(filterButton).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(chips).toHaveText([
      "Arama: “klavye”",
      "Kategori: Çevre Birimleri",
      "Stok durumu: Kritik stok",
    ]);
    assert.deepEqual(await skus(), ["SM-1002"]);
    // The old button is gone, so the focus continues at the list.
    const heading = page.getByRole("heading", { name: "Ürün listesi" });
    await expect(heading).toBeFocused();
    await expect(search).toHaveValue("klavye");
    await page.reload();
    await expect(chips).toHaveCount(3);
    await expect(state).toHaveValue("kritik");

    await clear.click();
    await expect(chips).toHaveCount(0);
    await expect(rows).toHaveCount(7);
    for (const control of [search, category, state])
      await expect(control).toHaveValue("");
    await expect(clear).toHaveCount(0);
    await expect(heading).toBeFocused();
    await page.goBack();
    await expect(chips).toHaveCount(3);
    await expect(search).toHaveValue("klavye");
    await expect(category).toHaveValue(devices);
    await expect(state).toHaveValue("kritik");
    await expect(rows).toHaveCount(1);
  });
  await check("products: unusable filters are explained", async () => {
    for (const [params, field, text] of [
      [{ kategori: "x" }, "kategori", "kategori bulunamadı"],
      [{ kategori: randomUUID() }, "kategori", "kategori bulunamadı"],
      [{ stok: "az" }, "stok", "stok durumu seçin"],
      [{ ara: "a\u0000b" }, "ara", "geçersiz karakter"],
      [{ ara: "ş".repeat(201) }, "ara", "En fazla 200 karakter"],
    ]) {
      await open(address(productsUrl, params));
      await expect(page.locator(`#filtre-${field}-hata`)).toContainText(text);
      await expect(page.locator(`#filtre-${field}`)).toHaveAttribute(
        "aria-invalid",
        "true",
      );
      await expect(page.getByText("Filtre uygulanmadı")).toBeVisible();
      await expect(rows).toHaveCount(0);
    }
    await clear.click();
    await expect(rows).toHaveCount(7);
  });
  await check("products: pages of equal names lose no row", async () => {
    await admin.query(
      `insert into public.products (category_id, sku, name)
       select $1, 'ES-' || i, 'Aynı Ad' from generate_series(1, 60) i`,
      [devices],
    );
    const { rows: stored } = await admin.query("select * from public.products");
    const collator = new Intl.Collator("tr-TR");
    const expected = stored
      .sort(
        (a, b) =>
          Number(a.archived_at !== null) - Number(b.archived_at !== null) ||
          collator.compare(a.name, b.name) ||
          (a.id < b.id ? -1 : 1),
      )
      .map((item) => item.sku);
    await open(productsUrl);
    await expect(position).toContainText("Toplam 67 ürün içinden 1–25 arası");
    assert.deepEqual(await walk(skus, 3), chunk(expected));
    await expect(position).toContainText("51–67 arası");
    await page.getByRole("link", { name: "Önceki" }).click();
    await expect(position).toContainText("Sayfa 2 / 3");
    await expect(
      page.getByRole("link", { name: "Sayfa 2", exact: true }),
    ).toHaveAttribute("aria-current", "page");

    // The filter stays while moving through the pages.
    await open(address(productsUrl, { ara: "aynı", stok: "kritik" }));
    const filtered = await walk(skus, 3);
    assert.deepEqual(
      filtered,
      chunk(expected.filter((sku) => sku.startsWith("ES-"))),
    );
    await expect(chips).toHaveCount(2);

    for (const [sayfa, number] of [
      ["99", 3],
      ["999999999", 3],
      ["0", 1],
      ["-1", 1],
      ["abc", 1],
    ]) {
      await open(address(productsUrl, { sayfa }));
      await expect(position).toContainText(`Sayfa ${number} / 3`);
      assert.deepEqual(await skus(), chunk(expected)[number - 1]);
    }
  });
  await check("products: a new product is found from its message", async () => {
    const id = await addProduct(cables, "ZZ-1", "Zımba", 0, 0);
    await open(address(productsUrl, { eklenen: id }));
    await expect(page.locator("#urun-eklendi")).toContainText("“Zımba” (ZZ-1)");
    await expect(rows.filter({ hasText: "ZZ-1" })).toHaveCount(0);
    await page.getByRole("link", { name: "Listede göster" }).click();
    await expect(chips).toHaveText(["Arama: “ZZ-1”"]);
    assert.deepEqual(await skus(), ["ZZ-1"]);
  });
  await check("products: loading and read failure", async () => {
    const lock = await admin.connect();
    try {
      await open(productsUrl);
      await lock.query("begin");
      await lock.query("lock table public.products in access exclusive mode");
      await page.getByLabel("Ürün adı veya SKU").fill("mouse");
      await filterButton.click();
      await expect(page.getByText("Liste yükleniyor…")).toBeVisible();
      await lock.query("rollback");
      await expect(chips).toHaveText(["Arama: “mouse”"]);
      await expect(rows).toHaveCount(1);
    } finally {
      await lock.query("rollback");
      lock.release();
    }
    await admin.query("revoke select on public.products from authenticated");
    try {
      await page.goto(address(productsUrl, { ara: "mouse" }));
      await expect(page.getByText("Sayfa açılamadı")).toBeVisible();
    } finally {
      await admin.query("grant select on public.products to authenticated");
    }
    await open(address(productsUrl, { ara: "mouse" }));
    await expect(rows).toHaveCount(1);
  });

  await check("movements: no history yet is not a filter result", async () => {
    await open(movementsUrl);
    await expect(page.getByText("Henüz hareket yok")).toBeVisible();
    await open(address(movementsUrl, { tur: "in" }));
    await expect(page.getByText("Sonuç bulunamadı")).toBeVisible();
  });
  // Times in UTC. Türkiye is UTC+3 now, and was UTC+2 in January 2015.
  for (const [product, type, quantity, at, reason] of [
    [headset, "opening", 8, "2015-01-09T21:59:59.999999Z"],
    [headset, "in", 1, "2015-01-09T22:00:00Z"],
    [mouse, "in", 30, "2026-12-14T20:59:59.999999Z"],
    [mouse, "out", 7, "2026-12-14T21:00:00Z"],
    [headset, "in", 20, "2026-12-15T09:00:00Z"],
    [mouse, "adjustment_out", 2, "2026-12-15T20:59:59.999999Z", "Sayım"],
    [headset, "out", 1, "2026-12-15T21:00:00Z"],
    [mouse, "out", 1, "2026-12-16T12:00:00Z"],
  ])
    await addMovement(product, type, quantity, at, reason);
  await check("movements: day limits in Türkiye time", async () => {
    const all = await allMovements();
    for (const [ilk, son, count] of [
      ["2026-12-15", "2026-12-15", 3],
      ["2026-12-14", "2026-12-14", 1],
      ["2026-12-16", "2026-12-16", 2],
      ["2026-12-14", "2026-12-15", 4],
      ["2026-12-15", "", 5],
      ["", "2026-12-14", 3],
      ["2015-01-09", "2015-01-09", 1],
      ["2015-01-10", "2015-01-10", 1],
      ["2026-12-13", "2026-12-13", 0],
      ["2026-12-17", "2027-12-31", 0],
      ["0001-01-01", "9999-12-31", 8],
    ]) {
      await open(address(movementsUrl, { ilk, son }));
      const expected = all.filter(
        ({ day }) => (!ilk || day >= ilk) && (!son || day <= son),
      );
      assert.equal(expected.length, count, `${ilk}/${son}`);
      assert.deepEqual(await shown(), texts(expected), `${ilk}/${son}`);
      await expect(
        summary.getByText(`${count} hareket`, { exact: true }),
      ).toBeVisible();
      if (!count)
        await expect(page.getByText("Sonuç bulunamadı")).toBeVisible();
    }
  });
  await check("movements: empty, reversed and invalid ranges", async () => {
    await open(address(movementsUrl, { ilk: "", son: "" }));
    await expect(rows).toHaveCount(8);
    await expect(chips).toHaveCount(0);
    for (const [params, field, text] of [
      [{ ilk: "2026-12-15", son: "2026-12-14" }, "son", "ilk günden önce"],
      [{ ilk: "2026-02-30" }, "ilk", "Geçerli bir tarih"],
      [{ son: "15.12.2026" }, "son", "Geçerli bir tarih"],
      [{ ilk: "0000-01-01" }, "ilk", "Geçerli bir tarih"],
      [{ tur: "satis" }, "tur", "hareket türü seçin"],
      [{ gecmisUrun: "x" }, "urun", "ürün bulunamadı"],
      [{ gecmisUrun: randomUUID() }, "urun", "ürün bulunamadı"],
    ]) {
      await open(address(movementsUrl, params));
      await expect(page.locator(`#filtre-${field}-hata`)).toContainText(text);
      await expect(page.getByText("Filtre uygulanmadı")).toBeVisible();
      await expect(rows).toHaveCount(0);
    }
    // The same refusal through the form; both days stay for correction.
    await open(movementsUrl);
    await page.getByLabel("İlk gün").fill("2026-12-16");
    await page.getByLabel("Son gün").fill("2026-12-15");
    await filterButton.click();
    await expect(page.locator("#filtre-son-hata")).toBeVisible();
    await expect(page.getByLabel("İlk gün")).toHaveValue("2026-12-16");
    for (const width of [1440, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await shot(`tarih-hata-${width}`);
    }
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.getByLabel("Son gün").fill("2026-12-16");
    await filterButton.click();
    await expect(chips).toHaveText(["Tarih: 16.12.2026"]);
    await expect(rows).toHaveCount(2);
  });
  await check("movements: product and type keep the real stock", async () => {
    // An archived product keeps its history but accepts no new movement.
    const setArchived = (value) =>
      admin.query("update public.products set archived_at = $2 where id = $1", [
        old,
        value,
      ]);
    await setArchived(null);
    await addMovement(old, "in", 4, "2026-12-10T09:00:00Z");
    await addMovement(old, "out", 4, "2026-12-11T09:00:00Z");
    await setArchived(new Date());
    const all = await allMovements();
    for (const [params, count] of [
      [{ gecmisUrun: mouse }, 4],
      [{ gecmisUrun: old }, 2],
      [{ tur: "out" }, 4],
      [{ tur: "opening" }, 1],
      [{ tur: "adjustment_in" }, 0],
      [{ gecmisUrun: mouse, tur: "out" }, 2],
      [{ gecmisUrun: mouse, tur: "out", ilk: "2026-12-16" }, 1],
      [{ gecmisUrun: headset, son: "2026-12-15" }, 3],
    ]) {
      await open(address(movementsUrl, params));
      const expected = all.filter(
        (row) =>
          (!params.gecmisUrun || row.product_id === params.gecmisUrun) &&
          (!params.tur || row.type === params.tur) &&
          (!params.ilk || row.day >= params.ilk) &&
          (!params.son || row.day <= params.son),
      );
      assert.equal(expected.length, count, JSON.stringify(params));
      assert.deepEqual(await shown(), texts(expected), JSON.stringify(params));
      await expect(chips).toHaveCount(Object.keys(params).length);
    }
    await expect(page.locator("#filtre-urun optgroup option")).toHaveText([
      "VGA Kablosu (SM-0912)",
    ]);
    // The form offers active products only, as before.
    await expect(
      page.locator("#hareket-urun option", { hasText: "SM-0912" }),
    ).toHaveCount(0);
  });

  await check("movements: filtering keeps the unsaved form", async () => {
    await open(address(movementsUrl, { urun: mouse }));
    await page.getByLabel("Hareket türü").selectOption("in");
    await page.getByLabel("Miktar (adet)").fill("5");
    await page.getByLabel("Türe göre").selectOption("out");
    await filterButton.click();
    await expect(chips).toHaveText(["Tür: Stok çıkışı"]);
    const heading = page.getByRole("heading", { name: "Hareket geçmişi" });
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
    await expect(page.locator("#hareket-urun")).toHaveValue(mouse);
    await expect(page.getByLabel("Hareket türü")).toHaveValue("in");
    await expect(page.getByLabel("Miktar (adet)")).toHaveValue("5");
    await clear.click();
    await expect(rows).toHaveCount(10);
    await expect(page.getByLabel("Miktar (adet)")).toHaveValue("5");
  });
  await check("movements: pages of equal times lose no row", async () => {
    // Sixty movements of two products in one instant.
    await admin.query(
      `insert into public.stock_movements (request_id, product_id, created_by,
         movement_type, quantity, occurred_at, created_at)
       select gen_random_uuid(), case when i % 2 = 0 then $1::uuid else $2::uuid end,
         $3, 'in', 1, '2026-12-20T10:00:00Z', now()
       from generate_series(1, 60) i`,
      [mouse, headset, identities[0]],
    );
    await admin.query(
      "update public.products set current_stock = current_stock + 30 where id = any($1)",
      [[mouse, headset]],
    );
    const all = await allMovements();
    await open(movementsUrl);
    await expect(position).toContainText(
      "Toplam 70 hareket içinden 1–25 arası",
    );
    assert.deepEqual(await walk(shown, 3), chunk(texts(all)));
    await open(address(movementsUrl, { gecmisUrun: mouse, tur: "in" }));
    assert.deepEqual(
      await walk(shown, 2),
      chunk(
        texts(
          all.filter((row) => row.product_id === mouse && row.type === "in"),
        ),
      ),
    );
    await expect(chips).toHaveCount(2);
    for (const sayfa of ["99", "999999999"]) {
      await open(address(movementsUrl, { sayfa }));
      assert.deepEqual(await shown(), chunk(texts(all))[2]);
    }
  });
  await check("movements: a save between pages shifts nothing", async () => {
    const before = texts(await allMovements());
    await open(movementsUrl);
    assert.deepEqual(await shown(), before.slice(0, PAGE));
    for (const [product, quantity] of [
      [mouse, 3],
      [headset, 2],
    ])
      assert.equal(
        (
          await asApp(
            adminToken,
            "select * from public.record_stock_movement($1, $2, 'in', $3)",
            [randomUUID(), product, quantity],
          )
        ).row.replayed,
        false,
      );
    await next.click();
    await expect(position).toContainText("Sayfa 2 / 3");
    assert.deepEqual(await shown(), before.slice(PAGE, 2 * PAGE));
    await expect(position).toContainText("Toplam 70 hareket");
    await expect(summary).toContainText("2 yeni hareket kaydedildi");
    // Saving with the form on this page does not move the list either.
    await page.locator("#hareket-urun").selectOption(mouse);
    await page.getByLabel("Hareket türü").selectOption("out");
    await page.getByLabel("Miktar (adet)").fill("4");
    await page.getByRole("button", { name: "Hareketi kaydet" }).click();
    await expect(page.locator("#hareket-sonuc")).toContainText("−4 adet");
    await expect(summary).toContainText("3 yeni hareket kaydedildi");
    assert.deepEqual(await shown(), before.slice(PAGE, 2 * PAGE));
    await next.click();
    await expect(position).toContainText("Sayfa 3 / 3");
    assert.deepEqual(await shown(), before.slice(2 * PAGE));
    await page.getByRole("link", { name: "Güncel listeyi göster" }).click();
    await expect(position).toContainText("Toplam 73 hareket");
    await expect(summary.locator(".notice")).toHaveCount(0);
    assert.deepEqual(await shown(), texts(await allMovements()).slice(0, PAGE));
    // An unknown or damaged marker only means "from the newest movement".
    for (const sonKayit of [randomUUID(), "x"]) {
      await open(address(movementsUrl, { sonKayit, sayfa: 2 }));
      await expect(position).toContainText("Toplam 73 hareket");
    }
  });

  await check("filtered lists need a permitted session", async () => {
    const urls = [
      address(productsUrl, { ara: "SM-1001" }),
      address(productsUrl, { stok: "kritik", sayfa: "2" }),
      address(movementsUrl, { gecmisUrun: mouse, ilk: "2026-12-01" }),
    ];
    const secret = /Kablosuz Mouse|Aynı Ad|Etkin filtreler/;
    const read = async (url, cookie) =>
      (await fetch(url, { headers: { cookie }, redirect: "manual" })).text();
    for (const url of urls) {
      for (const cookie of ["", outsiderCookie])
        assert.doesNotMatch(await read(url, cookie), secret);
      // Positive control: the same request does show the rows to the admin.
      assert.match(await read(url, adminCookie), secret);
    }
    for (const token of ["", outsiderToken])
      for (const table of ["products", "stock_movements", "categories"])
        assert.equal(
          (await asApp(token, `select from public.${table}`)).rowCount,
          0,
        );
    await admin.query(
      "update public.allowed_users set is_active = false where user_id = $1",
      [identities[0]],
    );
    for (const url of urls)
      assert.doesNotMatch(await read(url, adminCookie), secret);
    await admin.query(
      "update public.allowed_users set is_active = true where user_id = $1",
      [identities[0]],
    );
    const { rows: functions } = await admin.query(`select prosecdef,
        array(select grantee::regrole::text from aclexplode(proacl)
              where privilege_type = 'EXECUTE' and grantee <> proowner) as callers,
        exists (select 1 from aclexplode(proacl) where grantee = 0) as everyone
      from pg_proc where proname = 'search_text'`);
    assert.deepEqual(functions, [
      { prosecdef: false, callers: ["authenticated"], everyone: false },
    ]);
  });

  await check("layout at five widths, including longest texts", async () => {
    const filters = {
      gecmisUrun: headset,
      tur: "in",
      ilk: "2026-12-01",
      son: "2026-12-31",
    };
    const views = [
      ["urunler", productsUrl, { ara: "aynı", stok: "kritik", sayfa: 2 }],
      ["hareketler", movementsUrl, { ...filters, sayfa: 2 }],
    ];
    const widths = [1440, 1024, 768, 390, 320];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      for (const [name, url, params] of views) {
        await open(address(url, params));
        await expect(position).toContainText("Sayfa 2 /");
        await shot(`${name}-${width}`);
      }
    }
    await page.setViewportSize({ width: 320, height: 900 });
    await open(address(productsUrl, { ara: "bulunmayan ürün" }));
    await shot("sonuc-yok-320");

    await admin.query(
      "update public.products set name = $2, sku = $3 where id = $1",
      [headset, "Ş".repeat(200), "W".repeat(64)],
    );
    await admin.query("update public.categories set name = $2 where id = $1", [
      devices,
      "Ğ".repeat(100),
    ]);
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      for (const url of [
        address(productsUrl, { ara: "Ş".repeat(200), kategori: devices }),
        address(productsUrl, { kategori: devices, sayfa: 2 }),
        address(movementsUrl, { ...filters, sayfa: 1 }),
      ]) {
        await open(url);
        await expect(position).toBeVisible();
        const wide = await page.evaluate(() => {
          // The card hides what overflows it, so its parts are measured too.
          const card = document.querySelector(".card:has(> .data-table)");
          const limit = card.getBoundingClientRect().right;
          return [
            ...(document.documentElement.scrollWidth > innerWidth
              ? ["page"]
              : []),
            // On narrow screens the table head is hidden on purpose.
            ...[...card.querySelectorAll(":not(thead, thead *)")]
              .filter((item) => item.getBoundingClientRect().right > limit + 1)
              .map((item) => item.className || item.tagName),
          ];
        });
        assert.deepEqual(wide, [], `${width} ${url.slice(0, 60)}`);
        // Touch targets stay usable.
        const heights = await page
          .locator(
            ".filter-form input, .filter-form select, .filter-form .button, .pagination .button:visible",
          )
          .evaluateAll((all) => all.map((item) => item.offsetHeight));
        assert.ok(Math.min(...heights) >= 44, `${width}: ${heights}`);
      }
    }
    await page.setViewportSize({ width: 1280, height: 720 });
  });

  await check("5,000 products and 20,000 movements stay quick", async () => {
    // Synthetic rows written by the Test superuser: one busy product has half.
    await admin.query(
      `insert into public.products (category_id, sku, name, minimum_stock)
       select $1, 'YK-' || i, 'Yük Ürünü ' || md5(i::text), i % 3
       from generate_series(1, 5000) i`,
      [cables],
    );
    await admin.query(
      `with busy as (select array_agg(id order by sku) as ids
         from (select id, sku from public.products where sku like 'YK-1___') p)
       insert into public.stock_movements (request_id, product_id, created_by,
         movement_type, quantity, occurred_at, created_at)
       select gen_random_uuid(),
         case when i % 2 = 0 then ids[1] else ids[1 + i % 100] end, $1,
         case when i % 40 = 0 then 'out' else 'in' end, 1, at, at
       from busy, generate_series(1, 20000) i,
         lateral (select now() - i * interval '10 minutes' as at) t`,
      [identities[0]],
    );
    await admin.query(
      `update public.products p set current_stock = m.stock
       from (select product_id, sum(case when movement_type = 'out' then -quantity
               else quantity end) as stock
             from public.stock_movements group by product_id) m
       where m.product_id = p.id and p.sku like 'YK-%'`,
    );
    await admin.query("analyze public.stock_movements");
    await admin.query("analyze public.products");
    const { rows: busy } = await admin.query(
      "select product_id as id from public.stock_movements group by 1 order by count(*) desc limit 1",
    );
    const id = busy[0].id;
    for (const [name, url] of Object.entries({
      productsFirst: productsUrl,
      productsLast: address(productsUrl, { sayfa: 999 }),
      productsSearch: address(productsUrl, { ara: "ürünü ab" }),
      productsCritical: address(productsUrl, { stok: "kritik" }),
      movementsFirst: movementsUrl,
      movementsMiddle: address(movementsUrl, { sayfa: 400 }),
      movementsLast: address(movementsUrl, { sayfa: 999 }),
      movementsType: address(movementsUrl, { tur: "out", sayfa: 10 }),
      movementsDays: address(movementsUrl, {
        ilk: "2026-12-01",
        son: "2026-12-07",
      }),
      movementsBusyProductLast: address(movementsUrl, {
        gecmisUrun: id,
        sayfa: 999,
      }),
    })) {
      const times = [];
      for (let i = 0; i < 6; i++) {
        const start = performance.now();
        const answer = await fetch(url, { headers: { cookie: adminCookie } });
        assert.match(await answer.text(), /arası/, name);
        times.push(Math.round(performance.now() - start));
      }
      measurements[name] = times;
      console.log(name, times.join(" "));
      assert.ok(Math.max(...times.slice(1)) < 1000, `${name}: ${times}`);
    }
    // Deep pages of the large set are still exact, stock included.
    const all = texts(await allMovements());
    for (const sayfa of [400, 999]) {
      await open(address(movementsUrl, { sayfa }));
      const number = Math.min(sayfa, Math.ceil(all.length / PAGE));
      assert.deepEqual(await shown(), chunk(all)[number - 1]);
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
    measurements: {
      unit: "ms, six local page responses each; 5,000 synthetic products and 20,000 movements",
      ...measurements,
    },
    failure: failure ?? null,
    notRun: [
      "CSV export of the filtered rows (D13)",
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
