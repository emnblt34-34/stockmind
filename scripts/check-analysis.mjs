import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { Pool } from "pg";
import { localConfig, localTarget } from "../src/lib/local/config.ts";
import { adminPool, createIdentity, provisioner } from "./lib/local-admin.mjs";

// D12, T16-T19, T26, T27 and the analysis part of T15: the suggestions page
// against real Next.js/PostgreSQL in the separate Test cluster. Expected values
// are written by hand or worked out here from plain table dumps with whole
// numbers, never with the application's own modules. Credentials and cookies
// never enter evidence.
assert.equal(localTarget().name, "test", "Run through scripts/local-test.ps1.");
const config = localConfig();
const admin = await adminPool();
const app = new Pool({ ...config.database, ...config.app, max: 2 });
const output = "test-results/faz-12";
await mkdir(output, { recursive: true });
const analysisUrl = `${config.origin}/analiz`;
const productsUrl = `${config.origin}/urunler`;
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

// Fixtures count back from today, so today must not end during the run.
const [today, clock] = new Date(Date.now() + 3 * 3600_000)
  .toISOString()
  .split("T");
assert.ok(clock > "00:05" && clock < "23:30", "Too close to midnight; retry.");
/** The day `back` days before today, as YYYY-MM-DD. */
const dayAt = (back) =>
  new Date(Date.parse(`${today}T00:00:00Z`) - back * 86400_000)
    .toISOString()
    .slice(0, 10);
const shown = (day) => day.split("-").reverse().join(".");
const at = (back, time = "12:00") => `${dayAt(back)}T${time}+03:00`;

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
/** Tracked from noon 60 days ago, unless another start is given. */
async function addProduct(category, sku, name, options = {}) {
  const { minimum = 0, lead = 7, safety = 3, tracking = at(60) } = options;
  const { rows } = await admin.query(
    `insert into public.products (category_id, sku, name, minimum_stock,
       lead_time_days, safety_days, tracking_started_at)
     values ($1, $2, $3, $4, $5, $6, $7) returning id`,
    [category, sku, name, minimum, lead, safety, tracking],
  );
  return rows[0].id;
}
const sign = (type) => (["out", "adjustment_out"].includes(type) ? -1 : 1);
// Fixture with a chosen time; the application itself can only record "now".
async function addMovement(product, type, quantity, time) {
  await admin.query(
    `insert into public.stock_movements (request_id, product_id, created_by,
       movement_type, quantity, reason, occurred_at, created_at)
     values (gen_random_uuid(), $1, $2, $3, $4, $5, $6, now())`,
    [
      product,
      identities[0],
      type,
      quantity,
      type.startsWith("adjustment") ? "Sayım farkı" : null,
      time,
    ],
  );
  await admin.query(
    "update public.products set current_stock = current_stock + $2 where id = $1",
    [product, sign(type) * quantity],
  );
}
async function clearStock() {
  // History is immutable by trigger. Only this Test cluster's superuser may
  // bypass that, for this one transaction, to remove its own fixtures.
  const client = await admin.connect();
  await client.query("begin");
  await client.query("set local session_replication_role = replica");
  await client.query("delete from public.stock_movements");
  await client.query("commit");
  client.release();
  await admin.query("delete from public.products");
}
const collator = new Intl.Collator("tr-TR");
const localTime = (date) => new Date(date.getTime() + 3 * 3600_000);
/**
 * Every row of the list worked out from plain rows. Whole numbers (BigInt)
 * instead of the application's floating point; the database adds nothing up.
 */
async function expectedRows() {
  const { rows: products } = await admin.query(
    `select id, sku, name, current_stock::text as stock,
       minimum_stock::text as minimum, lead_time_days::text as lead,
       safety_days::text as safety,
       to_char(tracking_started_at at time zone 'UTC',
         'YYYY-MM-DD HH24:MI:SS.US') as tracking
     from public.products where archived_at is null`,
  );
  const { rows: movements } = await admin.query(
    `select product_id, quantity::text as quantity, occurred_at
     from public.stock_movements where movement_type = 'out'`,
  );
  const issued = new Map();
  for (const { product_id, quantity, occurred_at } of movements) {
    const day = localTime(occurred_at).toISOString().slice(0, 10);
    if (day >= dayAt(30) && day <= dayAt(1))
      issued.set(product_id, (issued.get(product_id) ?? 0n) + BigInt(quantity));
  }
  return products
    .map((product) => {
      const stock = BigInt(product.stock);
      const out = issued.get(product.id) ?? 0n;
      const critical = stock <= BigInt(product.minimum);
      // 00:00 in Türkiye; a JavaScript Date would lose the microseconds.
      const complete = product.tracking <= `${dayAt(31)} 21:00:00.000000`;
      const known = complete && out > 0n;
      const days = known ? (stock * 30n) / out : null;
      const missing =
        out * (BigInt(product.lead) + BigInt(product.safety)) - stock * 30n;
      const order = known && missing > 0n ? (missing + 29n) / 30n : 0n;
      const result = !complete
        ? "veri-yok"
        : !known
          ? "cikis-yok"
          : order > 0n
            ? "siparis"
            : "yeterli";
      return {
        ...product,
        critical,
        result,
        days,
        rank: stock === 0n ? 0 : critical ? 1 : order > 0n ? 2 : 3,
        row: [
          product.sku,
          stock,
          known ? days : null,
          known ? order : null,
        ].map((value) => (typeof value === "bigint" ? Number(value) : value)),
      };
    })
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        (a.days === null) - (b.days === null) ||
        Number((a.days ?? 0n) - (b.days ?? 0n)) ||
        collator.compare(a.name, b.name) ||
        (a.id < b.id ? -1 : 1),
    );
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
  await page.goto(`${config.origin}/`);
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

  const groups = page.locator(".data-table tbody");
  const summary = page.locator(".list-summary");
  const result = page.getByLabel("Analiz sonucu", { exact: true });
  const filterButton = page.getByRole("button", { name: "Filtrele" });
  const navigation = page.getByRole("navigation", { name: "Ana gezinme" });
  const open = async (query = "") => {
    await page.goto(`${analysisUrl}${query}`);
    // Streamed content is in the page, still hidden, before it takes its place.
    await expect(summary).toBeVisible();
  };
  /** The open page as text: [SKU, status, stock, average, days left, order]. */
  const read = () =>
    groups.evaluateAll((all) =>
      all.map((group) => [
        group.querySelector("th .sku").textContent,
        ...[...group.rows[0].querySelectorAll("td")].map(
          (cell) => cell.textContent,
        ),
      ]),
    );
  const rowOf = async (sku) => (await read()).find((row) => row[0] === sku);
  const reasonsOf = (sku) =>
    groups
      .filter({ has: page.getByText(sku, { exact: true }) })
      .locator(".reasons li")
      .allTextContents();
  /** The five numbers above the list. */
  const counts = () =>
    summary
      .locator("dd")
      .evaluateAll((all) =>
        all.map((item) => Number(item.textContent.replace(/\D/g, ""))),
      );
  async function shot(name) {
    await page.mouse.move(0, 0);
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `${output}/${name}.png`, fullPage: true });
  }
  const setProduct = (id, column, value) =>
    admin.query(`update public.products set ${column} = $2 where id = $1`, [
      id,
      value,
    ]);

  const devices = await addCategory("Çevre Birimleri");
  const cables = await addCategory("Kablolar");
  await check("no active product: no figures", async () => {
    await page.goto(analysisUrl);
    await expect(page.getByText("Değerlendirilecek ürün yok")).toBeVisible();
    const old = await addProduct(devices, "SM-0912", "VGA Kablosu");
    await addMovement(old, "opening", 40, at(40));
    await addMovement(old, "out", 39, at(9));
    await setProduct(old, "archived_at", new Date());
    await page.goto(analysisUrl);
    await expect(page.getByText("Değerlendirilecek ürün yok")).toBeVisible();
    await expect(page.locator(".data-table")).toHaveCount(0);
  });

  // Every expected number for these products is worked out by hand.
  const keyboard = await addProduct(devices, "SM-1002", "Mekanik Klavye", {
    minimum: 20,
  });
  const mouse = await addProduct(devices, "SM-1001", "Kablosuz Mouse", {
    minimum: 10,
  });
  const hdmi = await addProduct(cables, "SM-1006", "HDMI Kablo", {
    minimum: 5,
  });
  const disk = await addProduct(devices, "SM-1007", "Taşınabilir SSD", {
    minimum: 5,
  });
  // The tracking limit: 30 days begin at 00:00 on the first day of the period.
  const exact = await addProduct(cables, "SM-2001", "Ağ Kablosu", {
    lead: 5,
    safety: 2,
    tracking: at(30, "00:00"),
  });
  const late = await addProduct(cables, "SM-2002", "USB Çoklayıcı", {
    minimum: 20,
    tracking: at(30, "00:00:00.000001"),
  });
  const partial = await addProduct(devices, "SM-2003", "Web Kamerası", {
    tracking: at(31, "23:59:59.999999"),
  });
  const noDays = await addProduct(devices, "SM-2004", "Laptop Standı", {
    lead: 0,
    safety: 0,
  });
  const round = await addProduct(devices, "SM-2005", "Bluetooth Kulaklık", {
    lead: 15,
    safety: 0,
  });
  const slow = await addProduct(devices, "SM-2006", "Yazıcı Sehpası");
  for (const [product, type, quantity, time] of [
    [keyboard, "opening", 162, at(45)],
    [keyboard, "out", 50, at(31, "23:59:59.999999")], // before the period
    [keyboard, "out", 20, at(30, "00:00")], // first moment of the period
    [keyboard, "out", 40, at(15)],
    [keyboard, "out", 30, at(1, "23:59:59.999999")], // last moment of it
    [keyboard, "out", 7, at(0, "00:00")], // today
    [mouse, "opening", 130, at(45)],
    [mouse, "out", 90, at(12)], // one day; the other 29 count too
    [hdmi, "opening", 500, at(20)],
    [hdmi, "in", 100, at(18)],
    [hdmi, "adjustment_in", 30, at(10)],
    [hdmi, "adjustment_out", 200, at(5)],
    [disk, "opening", 45, at(40)],
    [disk, "out", 45, at(4)],
    [exact, "opening", 40, at(3)],
    [exact, "out", 30, at(1)], // tracked for long, first issued yesterday
    [late, "opening", 100, at(30, "00:01")],
    [late, "out", 90, at(30, "00:02")], // an old issue does not replace tracking
    [partial, "opening", 115, at(29)],
    [partial, "out", 100, at(28)],
    [noDays, "opening", 4, at(40)],
    [noDays, "out", 3, at(8)],
    [round, "opening", 63, at(40)],
    [round, "out", 62, at(8)],
    [slow, "opening", 10_001, at(40)],
    [slow, "out", 1, at(8)],
  ])
    await addMovement(product, type, quantity, time);
  const example = [
    ["SM-1007", "Stok bitti", "0 adet", "1,5 adet/gün", "0 gün", "15 adet"],
    ["SM-1002", "Kritik stok", "15 adet", "3,0 adet/gün", "5 gün", "15 adet"],
    ["SM-2002", "Kritik stok", "10 adet", "Yeterli veri yok", "—", "—"],
    // 62 × 15 / 30 − 1 = 30 exactly; a rounded average would give 31.
    [
      "SM-2005",
      "Sipariş önerilir",
      "1 adet",
      "2,07 adet/gün",
      "1 günden az",
      "30 adet",
    ],
    // 33.33 − 15 = 18.33, rounded up
    [
      "SM-2003",
      "Sipariş önerilir",
      "15 adet",
      "3,33 adet/gün",
      "4 gün",
      "19 adet",
    ],
    ["SM-2001", "Yeterli stok", "10 adet", "1,0 adet/gün", "10 gün", "0 adet"],
    [
      "SM-2004",
      "Minimumun üstünde",
      "1 adet",
      "0,1 adet/gün",
      "10 gün",
      "0 adet",
    ],
    ["SM-1001", "Yeterli stok", "40 adet", "3,0 adet/gün", "13 gün", "0 adet"],
    [
      "SM-2006",
      "Yeterli stok",
      "10.000 adet",
      "0,03 adet/gün",
      "1 yıldan uzun",
      "0 adet",
    ],
    [
      "SM-1006",
      "Minimumun üstünde",
      "430 adet",
      "Bu dönemde çıkış yok",
      "—",
      "—",
    ],
  ];

  await check("ten products match the hand calculation, in order", async () => {
    await open();
    assert.deepEqual(await read(), example);
    // Order suggested, critical, no order needed, no issues, not enough data.
    assert.deepEqual(await counts(), [4, 3, 4, 1, 1]);
    await expect(summary).toContainText(
      `Dönem: ${shown(dayAt(30))} – ${shown(dayAt(1))}`,
    );
    await expect(page.locator("main")).not.toContainText(/NaN|Infinity|∞/);
  });
  await check("T16 90 issues, stock 15, 7 + 3 days", async () => {
    assert.deepEqual((await rowOf("SM-1002")).slice(3), [
      "3,0 adet/gün",
      "5 gün",
      "15 adet",
    ]);
    assert.deepEqual(await reasonsOf("SM-1002"), [
      "Stok, minimumun (20 adet) altında.",
      "90 adet çıkış ÷ 30 gün = günde 3,0 adet.",
      "15 adet stok ÷ 3,0 → yeterlilik 5 gün.",
      "3,0 × (7 tedarik + 3 güvenlik) gün = 30 adet gerekir; 30 − 15 = 15 adet önerilir.",
    ]);
  });
  await check("T26 the same issues with stock 40 need no order", async () => {
    assert.deepEqual((await rowOf("SM-1001")).slice(3), [
      "3,0 adet/gün",
      "13 gün",
      "0 adet",
    ]);
    assert.ok((await reasonsOf("SM-1001")).at(-1).endsWith("bunu karşılıyor."));
  });
  await check("T17 short history: no figures, critical works", async () => {
    const reasons = await reasonsOf("SM-2002");
    assert.equal(reasons[0], "Stok, minimumun (20 adet) altında.");
    assert.ok(reasons[1].includes("30 tamamlanmış günün 29 günü doldu"));
    // Tracking began a moment after 00:00, so the next day is the first full one.
    assert.ok(reasons[2].includes(shown(dayAt(-1))));
    const today = await addProduct(devices, "SM-3001", "Bugün Eklenen", {
      tracking: new Date(),
    });
    await addMovement(today, "opening", 9, new Date());
    await addMovement(today, "out", 4, new Date());
    await open("?ara=SM-3001");
    assert.deepEqual(await read(), [
      ["SM-3001", "Minimumun üstünde", "5 adet", "Yeterli veri yok", "—", "—"],
    ]);
    assert.ok((await reasonsOf("SM-3001"))[0].includes("0 günü doldu"));
    await setProduct(today, "archived_at", new Date());
    await open("?ara=SM-3001");
    await expect(page.getByText("Sonuç bulunamadı")).toBeVisible();
  });
  await check("T18 and T19 only normal issues are consumption", async () => {
    await open();
    assert.deepEqual((await rowOf("SM-1006")).slice(3), [
      "Bu dönemde çıkış yok",
      "—",
      "—",
    ]);
    // An out-of-stock product without issues still gets no invented order.
    await addMovement(hdmi, "adjustment_out", 430, at(2));
    await open("?ara=SM-1006");
    assert.deepEqual(await read(), [
      ["SM-1006", "Stok bitti", "0 adet", "Bu dönemde çıkış yok", "—", "—"],
    ]);
    // Corrections, receipts and an opening leave a real average as it is.
    await addMovement(mouse, "adjustment_out", 25, at(6));
    await addMovement(mouse, "adjustment_in", 20, at(6));
    await addMovement(mouse, "in", 5, at(6));
    await open("?ara=SM-1001");
    assert.deepEqual((await read())[0], example[7]);
  });
  await check("T27 today is out, both ends of the period are in", async () => {
    const issuedText = async () => (await reasonsOf("SM-1002"))[1];
    await open("?ara=SM-1002");
    assert.ok((await issuedText()).startsWith("90 adet çıkış"));
    await addMovement(keyboard, "in", 3, at(0, "00:01"));
    await addMovement(keyboard, "out", 3, at(0, "00:02"));
    await open("?ara=SM-1002");
    assert.ok((await issuedText()).startsWith("90 adet çıkış"));
    // Exactly the tracking limit: one microsecond decides.
    await open("?ara=SM-200");
    assert.equal((await rowOf("SM-2001"))[3], "1,0 adet/gün");
    assert.equal((await rowOf("SM-2002"))[3], "Yeterli veri yok");
    assert.equal((await rowOf("SM-2003"))[3], "3,33 adet/gün");
    // The start is read from its own field, whatever the movements say.
    await setProduct(late, "tracking_started_at", at(30, "00:00"));
    await open("?ara=SM-2002");
    assert.deepEqual((await read())[0].slice(3), [
      "3,0 adet/gün",
      "3 gün",
      "20 adet",
    ]);
    await setProduct(late, "tracking_started_at", at(30, "00:00:00.000001"));
  });
  await check("the counted issues can be opened one by one", async () => {
    await open("?ara=SM-1002");
    await page.getByRole("link", { name: /sayılan çıkışları göster/ }).click();
    await expect(page.locator(".active-filters li")).toHaveText([
      "Ürün: Mekanik Klavye (SM-1002)",
      "Tür: Stok çıkışı",
      `Tarih: ${shown(dayAt(30))} – ${shown(dayAt(1))}`,
    ]);
    assert.deepEqual(
      (await page.locator(".data-table .stock-out").allTextContents()).map(
        (text) => Number(text.replace(/\D/g, "")),
      ),
      [30, 40, 20],
    );
  });

  await check("T15 critical stock is the same on three pages", async () => {
    for (const [minimum, status] of [
      [39, "Yeterli stok"],
      [40, "Kritik stok"],
      [41, "Kritik stok"],
    ]) {
      await setProduct(mouse, "minimum_stock", minimum);
      await open();
      assert.equal((await rowOf("SM-1001"))[1], status);
      const critical = (await counts())[1];
      assert.equal(critical, minimum === 39 ? 4 : 5);
      await page.goto(`${config.origin}/`);
      await expect(page.locator(".summary-value").nth(2)).toContainText(
        `${critical} ürün`,
      );
      await page.goto(`${productsUrl}?stok=kritik`);
      await expect(summary).toContainText(`${critical} etkin ürün`);
    }
    await open("?ara=SM-1001");
    assert.equal(
      (await reasonsOf("SM-1001"))[0],
      "Stok, minimumun (41 adet) altında.",
    );
    await setProduct(mouse, "minimum_stock", 10);
  });
  await check("filters by result, category and search", async () => {
    const skus = async () => (await read()).map(([sku]) => sku);
    for (const [value, expected] of [
      ["siparis", ["SM-1007", "SM-1002", "SM-2005", "SM-2003"]],
      ["kritik", ["SM-1007", "SM-1006", "SM-1002", "SM-2002"]],
      ["yeterli", ["SM-2001", "SM-2004", "SM-1001", "SM-2006"]],
      ["cikis-yok", ["SM-1006"]],
      ["veri-yok", ["SM-2002"]],
    ]) {
      await open(`?sonuc=${value}`);
      assert.deepEqual(await skus(), expected);
      // The breakdown stays that of all ten products.
      assert.deepEqual(await counts(), [4, 4, 4, 1, 1]);
      await expect(page.locator(".pagination")).toContainText(
        `Toplam ${expected.length} ürün`,
      );
    }
    await open();
    await page.getByLabel("Ürün adı veya SKU").fill("KABLO");
    await page.getByLabel("Kategori", { exact: true }).selectOption(cables);
    await result.selectOption("yeterli");
    await filterButton.click();
    await expect(page.locator(".active-filters li")).toHaveText([
      "Arama: “KABLO”",
      "Kategori: Kablolar",
      "Analiz sonucu: Sipariş önerilmeyen",
    ]);
    await expect(groups).toHaveCount(1);
    assert.deepEqual(await skus(), ["SM-2001"]);
    assert.deepEqual(await counts(), [0, 1, 1, 1, 0]);
    await expect(page.locator("#stok-onerileri")).toBeFocused();
    await page.getByRole("link", { name: "Filtreleri temizle" }).click();
    await expect(groups).toHaveCount(10);
    for (const query of ["?sonuc=x", "?kategori=x", "?ara=%00"]) {
      await page.goto(`${analysisUrl}${query}`);
      await expect(page.getByText("Filtre uygulanmadı")).toBeVisible();
      await expect(groups).toHaveCount(0);
    }
    await open("?ara=yok-boyle-urun");
    await expect(page.getByText("Sonuç bulunamadı")).toBeVisible();
  });

  await check("a saved movement and new days change the result", async () => {
    await open("?ara=SM-1001");
    await navigation.getByRole("link", { name: "Stok hareketleri" }).click();
    await page.locator("#hareket-urun").selectOption(mouse);
    await page.getByLabel("Hareket türü").selectOption("out");
    await page.getByLabel("Miktar (adet)").fill("25");
    await page.getByRole("button", { name: "Hareketi kaydet" }).click();
    await expect(page.locator("#hareket-sonuc")).toContainText("−25 adet");
    // The browser's own way back must not show the older figures. The issue of
    // today lowers the stock at once, but enters the average only tomorrow.
    await page.goBack();
    await expect(groups).toContainText("15 adet");
    assert.deepEqual((await read())[0].slice(2), [
      "15 adet",
      "3,0 adet/gün",
      "5 gün",
      "15 adet",
    ]);
    await open("?ara=SM-2004");
    await expect(groups).toContainText("Tedarik ve güvenlik günleri 0");
    await page.getByRole("link", { name: /güvenlik günlerini gir/ }).click();
    await page.locator("#urun-leadTimeDays").fill("20");
    await page.locator("#urun-safetyDays").fill("21");
    await page.getByRole("button", { name: "Değişiklikleri kaydet" }).click();
    await expect(page.getByText("(SM-2004) kaydedildi.")).toBeVisible();
    await page.goBack();
    await expect(groups).toContainText("20 tedarik + 21 güvenlik");
    // 3 × 41 / 30 − 1 = 3.1, rounded up
    assert.deepEqual((await rowOf("SM-2004")).slice(1), [
      "Sipariş önerilir",
      "1 adet",
      "0,1 adet/gün",
      "10 gün",
      "4 adet",
    ]);
  });
  await check("a suggestion orders nothing and writes nothing", async () => {
    const state = async () =>
      (
        await admin.query(`select
          (select md5(string_agg(p::text, '|' order by id)) from public.products p) as products,
          (select md5(string_agg(m::text, '|' order by id)) from public.stock_movements m) as movements`)
      ).rows[0];
    const before = await state();
    await open();
    await expect(
      page.locator("main").getByRole("button").filter({ visible: true }),
    ).toHaveText(["Filtrele"]);
    await expect(page.getByText("kesin tahmin değildir")).toBeVisible();
    assert.deepEqual(await state(), before);
  });

  await check("180 mixed products match a separate calculation", async () => {
    const ids = [];
    for (let i = 0; i < 180; i++)
      ids.push(
        await addProduct(
          i % 2 ? devices : cables,
          `KR-${i}`,
          `Ürün ${i % 40}`,
          {
            minimum: (i * 7) % 60,
            lead: i % 11,
            safety: i % 4,
            tracking: at(24 + (i % 13), i % 3 ? "12:00" : "00:00"),
          },
        ),
      );
    // Fixed steps instead of random numbers, so a failure can be repeated.
    await Promise.all(
      ids.map((id, i) => addMovement(id, "opening", 120 + (i % 30), at(50))),
    );
    for (let i = 0; i < 900; i++) {
      const type = ["out", "in", "out", "adjustment_out", "out"][i % 5];
      await addMovement(
        ids[(i * 13 + Math.floor(i / 180)) % 180],
        type,
        1 + (i % 23),
        new Date(Date.now() - ((i * 7919) % (40 * 1440)) * 60_000),
      );
    }
    // Lower stock than the movements leave, so that every result occurs.
    await Promise.all(
      ids.map((id, i) => setProduct(id, "current_stock", (i * 11) % 50)),
    );
    const expected = await expectedRows();
    assert.equal(expected.length, 190);
    const seen = [];
    let pages = 1;
    for (let number = 1; number <= pages; number++) {
      await open(`?sayfa=${number}`);
      const rows = await read();
      pages = Number(
        /Sayfa \d+ \/ (\d+)/.exec(
          await page.locator(".pagination p").textContent(),
        )[1],
      );
      seen.push(...rows);
    }
    assert.equal(pages, 8);
    const toNumber = (text) => Number(text.replace(/\D/g, ""));
    for (const [index, { row, critical }] of expected.entries()) {
      const [sku, status, stock, , days, order] = seen[index];
      assert.equal(sku, row[0], `position ${index}`);
      assert.equal(toNumber(stock), row[1], sku);
      const daysText =
        row[2] === null
          ? "—"
          : row[2] > 365
            ? "1 yıldan uzun"
            : row[2] === 0 && row[1] > 0
              ? "1 günden az"
              : `${row[2]} gün`;
      assert.equal(days, daysText, sku);
      assert.equal(order === "—" ? null : toNumber(order), row[3], sku);
      assert.equal(["Stok bitti", "Kritik stok"].includes(status), critical);
    }
    const count = (name) =>
      expected.filter(({ result }) => result === name).length;
    const total = [
      count("siparis"),
      expected.filter(({ critical }) => critical).length,
      count("yeterli"),
      count("cikis-yok"),
      count("veri-yok"),
    ];
    assert.deepEqual(await counts(), total);
    // Every result really occurs in this set.
    assert.ok(Math.min(...total) > 0, total.join(" "));
    await open("?sonuc=siparis&sayfa=999");
    const last = (await read()).map(([sku]) => sku);
    const orders = expected.filter(({ result }) => result === "siparis");
    assert.deepEqual(
      last,
      orders.slice(Math.floor((orders.length - 1) / 25) * 25).map((p) => p.sku),
    );
    measurements.mixedResults = total;
  });

  await check("keyboard: explanation, filter and focus", async () => {
    await open();
    const method = page.locator(".chart-details summary");
    await expect(page.locator(".method-list")).toBeHidden();
    await method.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".method-list")).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Ürün adı veya SKU")).toBeFocused();
    await page.keyboard.type("sm-1002");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/ara=sm-1002/);
    await expect(groups).toHaveCount(1);
    await expect(page.locator("#stok-onerileri")).toBeFocused();
  });
  await check("loading and read failure", async () => {
    const lock = await admin.connect();
    try {
      await open();
      await lock.query("begin");
      await lock.query("lock table public.products in access exclusive mode");
      await result.selectOption("kritik");
      await filterButton.click();
      await expect(page.getByText("Liste yükleniyor…")).toBeVisible();
      await expect(groups).toHaveCount(0);
      await lock.query("rollback");
      await expect(page.locator(".active-filters")).toContainText("Kritik");
    } finally {
      await lock.query("rollback");
      lock.release();
    }
    await admin.query("revoke select on public.products from authenticated");
    try {
      await page.goto(analysisUrl);
      await expect(page.getByText("Sayfa açılamadı")).toBeVisible();
      await expect(groups).toHaveCount(0);
    } finally {
      await admin.query("grant select on public.products to authenticated");
    }
  });
  await check("the analysis needs a permitted session", async () => {
    const secret = /Mekanik Klavye|SM-1002|Dönem:|Çevre Birimleri/;
    const html = async (cookie) =>
      (
        await fetch(`${analysisUrl}?ara=SM-1002`, {
          headers: { cookie },
          redirect: "manual",
        })
      ).text();
    const setActive = (value) =>
      admin.query(
        "update public.allowed_users set is_active = $2 where user_id = $1",
        [identities[0], value],
      );
    // The search text itself is in the address; the name is only in the data.
    for (const cookie of ["", outsiderCookie])
      assert.doesNotMatch(await html(cookie), /Mekanik Klavye|Dönem:|Çevre/);
    assert.match(await html(adminCookie), secret);
    await setActive(false);
    assert.doesNotMatch(await html(adminCookie), /Mekanik Klavye|Dönem:|Çevre/);
    await setActive(true);
    // The same rows asked from the database directly give nothing.
    for (const token of ["", outsiderToken])
      assert.deepEqual(
        (
          await asApp(
            token,
            `select (select count(*)::integer from public.products) as products,
               (select sum(quantity) from public.stock_movements) as moved`,
          )
        ).row,
        { products: 0, moved: null },
      );
    assert.equal(
      (
        await asApp(
          adminToken,
          "update public.products set tracking_started_at = now()",
        )
      ).code,
      "42501",
    );
  });

  await check("layout at five widths, including longest values", async () => {
    const widths = [1440, 1024, 768, 390, 320];
    await setProduct(noDays, "lead_time_days", 0);
    await setProduct(noDays, "safety_days", 0);
    // Only the small example stays, which is easy to check by eye.
    await admin.query(
      "update public.products set archived_at = now() where sku like 'KR-%'",
    );
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await open();
      await expect(groups).toHaveCount(10);
      await shot(`analiz-${width}`);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator(".chart-details summary").click();
    await shot("yontem-1440");
    await page.setViewportSize({ width: 320, height: 900 });
    await open("?sonuc=veri-yok");
    await shot("veri-yok-320");

    const maximum = 2_147_483_647;
    await admin.query(
      `update public.products set name = $2, sku = $3, minimum_stock = $4,
         current_stock = $4, lead_time_days = $4, safety_days = $4 where id = $1`,
      [keyboard, "Ş".repeat(200), "W".repeat(64), maximum],
    );
    await setProduct(disk, "lead_time_days", maximum);
    await addMovement(disk, "in", maximum, at(20));
    await addMovement(disk, "out", maximum, at(19));
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await open();
      await page.locator(".chart-details summary").click();
      const wide = await page.evaluate(() => {
        const found =
          document.documentElement.scrollWidth > innerWidth ? ["page"] : [];
        for (const card of document.querySelectorAll(".card")) {
          const limit = card.getBoundingClientRect();
          for (const item of card.querySelectorAll("*:not(thead, thead *)")) {
            const box = item.getBoundingClientRect();
            if (
              box.width &&
              (box.right > limit.right + 1 || box.left < limit.left - 1)
            )
              found.push(item.className || item.tagName);
          }
        }
        return found;
      });
      assert.deepEqual(wide, [], `${width}`);
      const heights = await page
        .locator(".summary-link, .chart-details summary, .filter-form .button")
        .evaluateAll((all) => all.map((item) => item.offsetHeight));
      assert.ok(Math.min(...heights) >= 43, `${width}: ${heights}`);
      await shot(`uzun-${width}`);
    }
    await page.setViewportSize({ width: 1280, height: 720 });
  });

  await check("5,000 products and 20,000 movements stay quick", async () => {
    await clearStock();
    await admin.query(
      `insert into public.products (category_id, sku, name, minimum_stock,
         lead_time_days, safety_days, tracking_started_at)
       select $1, 'YK-' || i, 'Yük Ürünü ' || md5(i::text), i % 3, i % 15, i % 5,
         now() - (20 + i % 60) * interval '1 day'
       from generate_series(1, 5000) i`,
      [devices],
    );
    await admin.query(
      `insert into public.stock_movements (request_id, product_id, created_by,
         movement_type, quantity, occurred_at, created_at)
       select gen_random_uuid(), ids[1 + (i * 7) % 4900], $1,
         case when i % 3 = 0 then 'in' else 'out' end, 1 + i % 9, at, at
       from (select array_agg(id order by sku) as ids from public.products) p,
         generate_series(1, 20000) i,
         lateral (select now() - i * interval '3 minutes' as at) t`,
      [identities[0]],
    );
    await admin.query(
      `update public.products set current_stock = abs(hashtext(sku)) % 40`,
    );
    await admin.query("analyze public.stock_movements");
    await admin.query("analyze public.products");
    const expected = await expectedRows();
    for (const [name, query] of [
      ["allProducts", ""],
      ["orders", "?sonuc=siparis"],
      ["search", "?ara=ürünü%20a"],
    ]) {
      const times = [];
      let size = 0;
      for (let i = 0; i < 6; i++) {
        const start = performance.now();
        const answer = await fetch(`${analysisUrl}${query}`, {
          headers: { cookie: adminCookie },
        });
        const text = await answer.text();
        assert.match(text, /Dönem:/);
        times.push(Math.round(performance.now() - start));
        size = text.length;
      }
      measurements[name] = times;
      measurements[`${name}Characters`] = size;
      console.log(name, times.join(" "), size);
      assert.ok(Math.max(...times.slice(1)) < 1000, `${name}: ${times}`);
      // One page travels, not the 5,000 products behind it.
      assert.ok(size < 300_000, `${name}: ${size}`);
    }
    for (const [query, rows] of [
      ["", expected],
      ["?sayfa=120", expected.slice(119 * 25)],
      [
        "?sonuc=siparis&sayfa=9",
        expected.filter(({ result }) => result === "siparis").slice(200),
      ],
    ]) {
      await open(query);
      assert.deepEqual(
        (await read()).map(([sku]) => sku),
        rows.slice(0, 25).map(({ sku }) => sku),
      );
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
    await clearStock();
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
      "CSV export of the analysis (D13)",
      "a page left open over midnight",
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
