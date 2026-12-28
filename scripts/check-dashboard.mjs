import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { Pool } from "pg";
import { localConfig, localTarget } from "../src/lib/local/config.ts";
import { adminPool, createIdentity, provisioner } from "./lib/local-admin.mjs";

// D11, T14 and the panel part of T15: cards, daily chart and product ranking
// against real Next.js/PostgreSQL in the separate Test cluster. Expected values
// are written by hand or added up here from plain table dumps, never with the
// application's own query. Credentials and cookies never enter evidence.
assert.equal(localTarget().name, "test", "Run through scripts/local-test.ps1.");
const config = localConfig();
const admin = await adminPool();
const app = new Pool({ ...config.database, ...config.app, max: 2 });
const output = "test-results/faz-11";
await mkdir(output, { recursive: true });
const panelUrl = `${config.origin}/`;
const monthUrl = `${panelUrl}?donem=30`;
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
async function addProduct(category, sku, name, minimum) {
  const { rows } = await admin.query(
    `insert into public.products (category_id, sku, name, minimum_stock)
     values ($1, $2, $3, $4) returning id`,
    [category, sku, name, minimum],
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
/** The whole panel worked out from plain rows; the database adds nothing up. */
async function expectedPanel(length) {
  const { rows: products } = await admin.query(
    `select id, sku, name, current_stock::float8 as stock,
       minimum_stock::float8 as minimum, archived_at is not null as archived
     from public.products`,
  );
  const { rows: movements } = await admin.query(
    `select product_id, movement_type as type, quantity::float8 as quantity,
       occurred_at from public.stock_movements`,
  );
  const days = new Map(
    Array.from({ length }, (_, back) => [dayAt(back), { in: 0, out: 0 }]),
  );
  const issued = new Map();
  for (const { product_id, type, quantity, occurred_at } of movements) {
    const day = new Date(occurred_at.getTime() + 3 * 3600_000)
      .toISOString()
      .slice(0, 10);
    if (!days.has(day) || !["in", "out"].includes(type)) continue;
    days.get(day)[type] += quantity;
    if (type === "out")
      issued.set(product_id, (issued.get(product_id) ?? 0) + quantity);
  }
  const active = products.filter((product) => !product.archived);
  return {
    active: active.length,
    stock: active.reduce((sum, product) => sum + product.stock, 0),
    critical: active.filter(({ stock, minimum }) => stock <= minimum).length,
    days: [...days].map(([day, total]) => [day, total.in, total.out]),
    top: products
      .filter((product) => issued.has(product.id))
      .map((product) => ({ ...product, quantity: issued.get(product.id) }))
      .sort(
        (a, b) =>
          b.quantity - a.quantity ||
          collator.compare(a.name, b.name) ||
          (a.id < b.id ? -1 : 1),
      )
      .slice(0, 5)
      .map((product) => `${product.sku} ${product.quantity}`),
  };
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
  await page.goto(panelUrl);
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

  const card = (label) =>
    page.locator(".summary-card").filter({
      has: page.getByRole("heading", { name: label, exact: true }),
    });
  const chart = page.locator(".chart-body").first();
  const bars = page.locator(".chart-day");
  const recent = page.locator(".row-list > li");
  const week = page.getByRole("link", { name: "Son 7 gün" });
  const month = page.getByRole("link", { name: "Son 30 gün" });
  const navigation = page.getByRole("navigation", { name: "Ana gezinme" });
  const digits = (text) => Number(text.replace(/\D/g, ""));
  // Streamed content is in the page, still hidden, before it takes its place.
  const ready = async () => {
    await expect(card("Eldeki toplam stok")).toBeVisible();
    await expect(page.locator(".summary-card")).toHaveCount(3);
  };
  const open = async (url) => {
    await page.goto(url);
    await ready();
  };
  /** Every figure on the open panel, as a person would read it. */
  const read = () =>
    page.evaluate(() => {
      const toNumber = (text) => Number(text.replace(/\D/g, ""));
      const cells = (row) => [...row.children].map((item) => item.textContent);
      const [active, stock, critical] = [
        ...document.querySelectorAll(".summary-value"),
      ].map((item) => toNumber(item.textContent));
      return {
        active,
        stock,
        critical,
        days: [...document.querySelectorAll(".small-table tbody tr")].map(
          (row) => {
            const [day, received, issued] = cells(row);
            return [
              day.split(".").reverse().join("-"),
              toNumber(received),
              toNumber(issued),
            ];
          },
        ),
        top: [...document.querySelectorAll(".top-products > li")].map(
          (row) =>
            `${row.querySelector(".sku").textContent} ${toNumber(row.querySelector("strong").textContent)}`,
        ),
      };
    });
  /** Compares the drawn bars with the values; a small one is at least 3 px. */
  async function assertBars(days) {
    const { plot, top, heights } = await page.evaluate(() => ({
      plot: document.querySelector(".chart-plot").offsetHeight,
      top: Number(
        [...document.querySelectorAll(".chart-axis span")]
          .at(-1)
          .textContent.replace(/\D/g, ""),
      ),
      heights: [...document.querySelectorAll(".chart-day")]
        .map((day) =>
          [...day.querySelectorAll(".chart-bar")].map((bar) =>
            getComputedStyle(bar).visibility === "hidden"
              ? 0
              : bar.getBoundingClientRect().height,
          ),
        )
        .reverse(),
    }));
    assert.equal(heights.length, days.length);
    for (const [index, [day, ...values]] of days.entries())
      for (const [side, value] of values.entries()) {
        const height = value && Math.max(3, (value / top) * plot);
        assert.ok(
          Math.abs(heights[index][side] - height) < 0.5,
          `${day}: ${heights[index][side]} px for ${value} of ${top}`,
        );
      }
  }
  async function shot(name) {
    await page.mouse.move(0, 0);
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `${output}/${name}.png`, fullPage: true });
  }

  await check("no records at all", async () => {
    for (const [url, length] of [
      [panelUrl, 7],
      [monthUrl, 30],
    ]) {
      await open(url);
      assert.deepEqual(await read(), {
        active: 0,
        stock: 0,
        critical: 0,
        days: Array.from({ length }, (_, back) => [dayAt(back), 0, 0]),
        top: [],
      });
      await expect(chart).toContainText(
        "Bu dönemde stok girişi veya çıkışı yok.",
      );
      await expect(bars).toHaveCount(0);
      await expect(
        page.getByText("Stoğu minimuma inmiş ürün yok"),
      ).toBeVisible();
      await expect(page.getByText("Bu dönemde stok çıkışı yok")).toBeVisible();
      await expect(page.getByText("Henüz hareket yok")).toBeVisible();
      await expect(page.locator(".summary-critical")).toHaveCount(0);
    }
    for (const width of [1440, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await open(panelUrl);
      await shot(`bos-${width}`);
    }
    await page.setViewportSize({ width: 1280, height: 720 });
  });

  const devices = await addCategory("Çevre Birimleri");
  await check("a period with receipts only", async () => {
    const product = await addProduct(devices, "SM-1", "Yalnız Giriş", 0);
    await addMovement(product, "opening", 5, at(3));
    await open(panelUrl);
    // Opening stock is on hand, but it is not a receipt.
    await expect(chart).toContainText(
      "Bu dönemde stok girişi veya çıkışı yok.",
    );
    await expect(bars).toHaveCount(0);
    await expect(recent).toHaveCount(1);
    await expect(card("Eldeki toplam stok")).toContainText("5 adet");
    await addMovement(product, "in", 1200, at(2));
    await open(panelUrl);
    await expect(chart).toContainText(
      "Bu dönemde 1.200 adet giriş var; stok çıkışı yok.",
    );
    const { days, top } = await read();
    assert.deepEqual(days[2], [dayAt(2), 1200, 0]);
    assert.deepEqual(top, []);
    await expect(page.getByText("Bu dönemde stok çıkışı yok")).toBeVisible();
    await expect(page.locator(".chart-bar:not([data-empty])")).toHaveCount(1);
    await clearStock();
  });

  // The small example of T14. Every expected number below is added by hand.
  const mouse = await addProduct(devices, "SM-1001", "Kablosuz Mouse", 15);
  const keyboard = await addProduct(devices, "SM-1002", "Mekanik Klavye", 20);
  const cable = await addProduct(devices, "SM-1003", "USB-C Kablo", 50);
  const headset = await addProduct(
    devices,
    "SM-1004",
    "Bluetooth Kulaklık",
    15,
  );
  await addProduct(devices, "SM-1005", "Taşınabilir SSD", 0);
  const old = await addProduct(devices, "SM-0912", "VGA Kablosu", 10);
  for (const [product, type, quantity, time] of [
    [mouse, "opening", 30, at(40)],
    [mouse, "in", 100, at(30, "23:59:59.999999")], // before the 30 days
    [mouse, "in", 5, at(29, "00:00")], // first moment of the 30 days
    [mouse, "in", 20, at(6, "00:00")], // first moment of the 7 days
    [mouse, "adjustment_out", 2, at(2)],
    [mouse, "out", 7, at(1, "23:59:59.999999")], // last moment of yesterday
    [mouse, "out", 3, at(0, "00:00")], // first moment of today
    [keyboard, "in", 40, at(8)],
    [keyboard, "out", 10, at(7, "23:59:59.999999")], // before the 7 days
    [keyboard, "out", 25, at(3)],
    [cable, "opening", 50, at(2)],
    [headset, "in", 60, at(10)],
    [headset, "out", 25, at(3)],
    [headset, "adjustment_in", 4, at(3)],
    [old, "in", 9, at(5)],
    [old, "out", 4, at(5)],
  ])
    await addMovement(product, type, quantity, time);
  await admin.query(
    "update public.products set archived_at = now() where id = $1",
    [old],
  );

  await check("T14 cards match the hand calculation", async () => {
    await open(panelUrl);
    // 143 mouse + 5 keyboard + 50 cable + 39 headset + 0 disk; 5 archived.
    const { active, stock, critical } = await read();
    assert.deepEqual([active, stock, critical], [5, 237, 3]);
    await expect(card("Aktif ürün")).toContainText("5 ürün");
    await expect(card("Eldeki toplam stok")).toContainText("237 adet");
    await expect(card("Eldeki toplam stok")).toContainText(
      "Arşivdeki ürünlerde ayrıca 5 adet var",
    );
    await expect(card("Kritik stoktaki ürün")).toContainText("3 ürün");
    await expect(card("Kritik stoktaki ürün")).toContainText(
      "1 tanesinin stoğu bitti",
    );
  });
  await check("T14 seven days match the hand calculation", async () => {
    const { days, top } = await read();
    assert.deepEqual(days, [
      [dayAt(0), 0, 3],
      [dayAt(1), 0, 7],
      [dayAt(2), 0, 0],
      [dayAt(3), 0, 50],
      [dayAt(4), 0, 0],
      [dayAt(5), 9, 4],
      [dayAt(6), 20, 0],
    ]);
    await assertBars(days);
    // Equal quantities are ordered by name.
    assert.deepEqual(top, [
      "SM-1004 25",
      "SM-1002 25",
      "SM-1001 10",
      "SM-0912 4",
    ]);
    await expect(chart).toContainText(
      "Bu dönemde 29 adet giriş, 64 adet çıkış var.",
    );
    await expect(chart).toContainText("günü: 50 adet.");
    await expect(page.locator(".chart-legend li")).toHaveText([
      "Stok girişi: 29 adet",
      "Stok çıkışı: 64 adet",
    ]);
    await expect(
      page.getByRole("heading", {
        name: `Son 7 gün: ${shown(dayAt(6))} – ${shown(today)}`,
      }),
    ).toBeVisible();
    await expect(page.locator(".top-products > li").last()).toContainText(
      "Arşivde",
    );
  });
  await check("T14 thirty days match the hand calculation", async () => {
    await month.click();
    await expect(page).toHaveURL(monthUrl);
    await expect(
      page.getByRole("heading", {
        name: `Son 30 gün: ${shown(dayAt(29))} – ${shown(today)}`,
      }),
    ).toBeVisible();
    const { days, top, stock } = await read();
    const expected = {
      0: [0, 3],
      1: [0, 7],
      3: [0, 50],
      5: [9, 4],
      6: [20, 0],
      7: [0, 10],
      8: [40, 0],
      10: [60, 0],
      29: [5, 0],
    };
    assert.deepEqual(
      days,
      Array.from({ length: 30 }, (_, back) => [
        dayAt(back),
        ...(expected[back] ?? [0, 0]),
      ]),
    );
    await assertBars(days);
    assert.deepEqual(top, [
      "SM-1002 35",
      "SM-1004 25",
      "SM-1001 10",
      "SM-0912 4",
    ]);
    // The cards describe now, whatever the period is.
    assert.equal(stock, 237);
    await expect(chart).toContainText(
      "Bu dönemde 134 adet giriş, 74 adet çıkış var.",
    );
    // An unknown period shows the default one, with its dates.
    for (const donem of ["31", "x", "-1"]) {
      await open(`${panelUrl}?donem=${donem}`);
      assert.equal((await read()).days.length, 7);
      await expect(week).toHaveAttribute("aria-current", "true");
    }
  });
  await check("newest movements, every type", async () => {
    await open(panelUrl);
    const texts = await recent.allInnerTexts();
    assert.equal(texts.length, 5);
    for (const [index, parts] of [
      ["SM-1001", "Stok çıkışı", "−3 adet"],
      ["SM-1001", "Stok çıkışı", "−7 adet"],
    ].entries())
      for (const part of parts) assert.ok(texts[index].includes(part), part);
    assert.ok(texts.some((text) => text.includes("Açılış stoğu")));
    assert.ok(texts.some((text) => text.includes("Düzeltme çıkışı")));
  });

  /** The panel and the filtered product list count the same products. */
  async function assertCritical(count) {
    await open(panelUrl);
    assert.equal((await read()).critical, count);
    await page.goto(`${productsUrl}?stok=kritik`);
    await expect(page.locator(".list-summary")).toContainText(
      `${count} etkin ürün`,
    );
  }
  await check(
    "T15 critical stock includes equality, as the list does",
    async () => {
      const setMinimum = (value) =>
        admin.query(
          "update public.products set minimum_stock = $2 where id = $1",
          [cable, value],
        );
      await assertCritical(3);
      await setMinimum(49); // 50 in stock: one above the minimum
      await assertCritical(2);
      await setMinimum(51);
      await assertCritical(3);
      await setMinimum(50);
      await assertCritical(3);
      await admin.query(
        "update public.products set archived_at = now() where id = $1",
        [cable],
      );
      await assertCritical(2);
      await admin.query(
        "update public.products set archived_at = null where id = $1",
        [cable],
      );
      await open(panelUrl);
      await page.getByRole("link", { name: "Kritik ürünleri göster" }).click();
      await expect(page.locator(".active-filters li")).toHaveText([
        "Stok durumu: Kritik stok",
      ]);
      await expect(page.locator(".data-table tbody tr")).toHaveCount(3);
    },
  );
  await check("a ranked product leads to exactly its issues", async () => {
    await open(monthUrl);
    await page.getByRole("link", { name: "Mekanik Klavye" }).click();
    await expect(page.locator(".active-filters li")).toHaveText([
      "Ürün: Mekanik Klavye (SM-1002)",
      "Tür: Stok çıkışı",
      `Tarih: ${shown(dayAt(29))} – ${shown(today)}`,
    ]);
    const quantities = await page
      .locator(".data-table tbody .stock-out")
      .allTextContents();
    assert.deepEqual(quantities.map(digits), [25, 10]);
  });

  await check("a saved movement is on the panel at once", async () => {
    const form = async (type, quantity) => {
      await page.locator("#hareket-urun").selectOption(mouse);
      await page.getByLabel("Hareket türü").selectOption(type);
      await page.getByLabel("Miktar (adet)").fill(String(quantity));
      await page.getByRole("button", { name: "Hareketi kaydet" }).click();
    };
    const result = page.locator("#hareket-sonuc");
    const state = async () => {
      await ready();
      const { stock, days, top } = await read();
      return [stock, ...days[0].slice(1), top[0]];
    };
    await open(panelUrl);
    assert.deepEqual(await state(), [237, 0, 3, "SM-1004 25"]);
    await navigation.getByRole("link", { name: "Stok hareketleri" }).click();
    await form("in", 6);
    await expect(result).toContainText("+6 adet");
    await navigation.getByRole("link", { name: "Kontrol paneli" }).click();
    assert.deepEqual(await state(), [243, 6, 3, "SM-1004 25"]);
    await expect(recent.first()).toContainText("+6 adet");

    await page.goBack();
    await form("out", 20);
    await expect(result).toContainText("−20 adet");
    // The browser's own way back must not show the older figures either.
    await page.goBack();
    await expect(recent.first()).toContainText("−20 adet");
    assert.deepEqual(await state(), [223, 6, 23, "SM-1001 30"]);

    // A refused movement and a repeated request change nothing.
    await navigation.getByRole("link", { name: "Stok hareketleri" }).click();
    await form("out", 9999);
    await expect(result).toContainText("Yetersiz stok");
    const request = [randomUUID(), mouse];
    for (const replayed of [false, true])
      assert.equal(
        (
          await asApp(
            adminToken,
            "select * from public.record_stock_movement($1, $2, 'in', 7)",
            request,
          )
        ).row.replayed,
        replayed,
      );
    await open(panelUrl);
    assert.deepEqual(await state(), [230, 13, 23, "SM-1001 30"]);
  });
  await check("figures belong together during simultaneous saves", async () => {
    let writing = true;
    let saved = 0;
    const writer = (async () => {
      while (writing) {
        await asApp(
          adminToken,
          "select * from public.record_stock_movement($1, $2, 'in', 1)",
          [randomUUID(), mouse],
        );
        saved++;
      }
    })();
    const seen = new Set();
    try {
      for (let i = 0; i < 20; i++) {
        await open(panelUrl);
        const { stock, days } = await read();
        // Only receipts of today are being saved: 230 - 13 stays the difference.
        assert.equal(stock - days[0][1], 217);
        seen.add(stock);
      }
    } finally {
      writing = false;
      await writer;
    }
    assert.ok(seen.size > 5, `${seen.size} different states`);
    await open(panelUrl);
    assert.equal((await read()).stock, 230 + saved);
  });
  await check("300 mixed movements match a separate calculation", async () => {
    const products = [];
    for (let i = 0; i < 12; i++)
      products.push(await addProduct(devices, `KR-${i}`, "Aynı Ad", i * 60));
    for (const product of products)
      await addMovement(product, "opening", 500, at(46));
    // Fixed steps instead of random numbers, so a failure can be repeated.
    for (let i = 0; i < 300; i++) {
      const type = ["in", "in", "out", "adjustment_in", "out", "in"][i % 6];
      const minutes = (i * 7919) % (45 * 1440);
      await addMovement(
        products[(i * 5 + Math.floor(i / 12)) % 12],
        type,
        type === "out" ? 1 + (i % 4) : 5 + (i % 17),
        new Date(Date.now() - minutes * 60_000).toISOString(),
      );
    }
    await admin.query(
      "update public.products set archived_at = now() where sku = 'KR-3'",
    );
    for (const [url, length] of [
      [panelUrl, 7],
      [monthUrl, 30],
    ]) {
      await open(url);
      const panel = await read();
      assert.deepEqual(panel, await expectedPanel(length));
      await assertBars(panel.days);
      await expect(page.locator(".top-note")).toContainText("ilk 5");
    }
  });

  await check("keyboard: period, table and focus", async () => {
    await open(panelUrl);
    await expect(week).toHaveAttribute("aria-current", "true");
    await week.focus();
    await page.keyboard.press("Tab");
    await expect(month).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(monthUrl);
    await expect(month).toHaveAttribute("aria-current", "true");
    await expect(month).toBeFocused();
    await expect(week).not.toHaveAttribute("aria-current", "true");
    const table = page.locator(".small-table");
    await expect(table).toBeHidden();
    await page.keyboard.press("Tab");
    await expect(page.locator(".chart-details summary")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(table).toBeVisible();
    await expect(table.locator("tbody tr")).toHaveCount(30);
    await page.goBack();
    await expect(week).toHaveAttribute("aria-current", "true");
    // The bars are decoration for a screen reader; the sentence and table speak.
    await expect(page.locator(".chart")).toHaveAttribute("aria-hidden", "true");
  });
  await check("loading and read failure", async () => {
    const lock = await admin.connect();
    try {
      await open(panelUrl);
      await lock.query("begin");
      await lock.query("lock table public.products in access exclusive mode");
      await month.click();
      await expect(month.getByRole("status")).toHaveText("Yükleniyor…");
      // The former figures stay, under their own dates.
      await expect(page.locator("#donem")).toContainText("Son 7 gün");
      await expect(page.locator(".summary-card")).toHaveCount(3);
      await lock.query("rollback");
      await expect(page.locator("#donem")).toContainText("Son 30 gün");
      await expect(month.getByRole("status")).toHaveText("");

      await page.goto(`${config.origin}/analiz`);
      await lock.query("begin");
      await lock.query("lock table public.products in access exclusive mode");
      await navigation.getByRole("link", { name: "Kontrol paneli" }).click();
      await expect(page.getByText("Panel verileri yükleniyor…")).toBeVisible();
      await lock.query("rollback");
      await expect(page.locator(".summary-card")).toHaveCount(3);
    } finally {
      await lock.query("rollback");
      lock.release();
    }
    await admin.query("revoke select on public.products from authenticated");
    try {
      await page.goto(panelUrl);
      await expect(page.getByText("Sayfa açılamadı")).toBeVisible();
      await expect(page.locator(".summary-card")).toHaveCount(0);
    } finally {
      await admin.query("grant select on public.products to authenticated");
    }
  });
  await check("the panel needs a permitted session", async () => {
    const secret = /Kablosuz Mouse|SM-1001|Eldeki toplam stok|chart-day/;
    const html = async (url, cookie) =>
      (await fetch(url, { headers: { cookie }, redirect: "manual" })).text();
    const setActive = (value) =>
      admin.query(
        "update public.allowed_users set is_active = $2 where user_id = $1",
        [identities[0], value],
      );
    for (const url of [panelUrl, monthUrl]) {
      for (const cookie of ["", outsiderCookie])
        assert.doesNotMatch(await html(url, cookie), secret);
      // Positive control: the same request does show the panel to the admin.
      assert.match(await html(url, adminCookie), secret);
      await setActive(false);
      assert.doesNotMatch(await html(url, adminCookie), secret);
      await setActive(true);
    }
    // The same sums asked from the database directly add up nothing.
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
  });

  await check("layout at five widths, including longest values", async () => {
    const widths = [1440, 1024, 768, 390, 320];
    // Back to the small example, which is easy to check by eye.
    await clearStock();
    const example = [];
    for (const [sku, name, minimum] of [
      ["SM-1001", "Kablosuz Mouse", 15],
      ["SM-1002", "Mekanik Klavye", 20],
      ["SM-1003", "USB-C Kablo", 50],
      ["SM-1004", "Bluetooth Kulaklık", 15],
      ["SM-1005", "Laptop Standı", 5],
      ["SM-1006", "Taşınabilir SSD", 10],
    ])
      example.push(await addProduct(devices, sku, name, minimum));
    for (const [index, product] of example.entries()) {
      if (index < 5) await addMovement(product, "opening", 60, at(33));
      for (let back = 28 - index; back >= 0 && index < 5; back -= 3 + index) {
        await addMovement(
          product,
          "in",
          12 + ((back * 7) % 23),
          at(back, "00:01"),
        );
        await addMovement(
          product,
          "out",
          9 + ((back * 5) % 19),
          at(back, "00:02"),
        );
      }
    }
    await addMovement(example[4], "adjustment_out", 3, at(1, "17:40"));
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      for (const [name, url] of [
        ["panel", panelUrl],
        ["panel-30", monthUrl],
      ]) {
        await open(url);
        await shot(`${name}-${width}`);
      }
    }
    await page.locator(".chart-details summary").click();
    await shot("tablo-320");
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(monthUrl);
    await bars.nth(20).hover();
    await expect(bars.nth(20).locator(".chart-tip")).toBeVisible();
    await page.screenshot({ path: `${output}/ipucu-1440.png` });

    await admin.query(
      "update public.products set name = $2, sku = $3 where id = $1",
      [example[0], "Ş".repeat(200), "W".repeat(64)],
    );
    const maximum = 2_147_483_647;
    for (const product of example.slice(1, 3)) {
      await admin.query(
        "update public.products set current_stock = 0 where id = $1",
        [product],
      );
      await addMovement(product, "in", maximum, at(0, "00:03"));
    }
    await admin.query(
      "update public.products set current_stock = $2 where id = $1",
      [example[0], maximum],
    );
    await addMovement(example[0], "out", maximum, at(0, "00:04"));
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      for (const url of [panelUrl, monthUrl]) {
        await open(url);
        await page.locator(".chart-details summary").click();
        await expect(card("Eldeki toplam stok")).toContainText("4.294.967.");
        const wide = await page.evaluate(() => {
          const found =
            document.documentElement.scrollWidth > innerWidth ? ["page"] : [];
          for (const card of document.querySelectorAll(".card")) {
            const limit = card.getBoundingClientRect();
            for (const item of card.querySelectorAll("*")) {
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
        assert.deepEqual(wide, [], `${width} ${url}`);
        // The readout of every day stays inside the page.
        for (const index of [0, 3, (await bars.count()) - 1]) {
          await bars.nth(index).hover();
          const tip = bars.nth(index).locator(".chart-tip");
          await expect(tip).toBeVisible();
          const box = await tip.boundingBox();
          assert.ok(box.x >= 0 && box.x + box.width <= width, `tip ${width}`);
        }
        const heights = await page
          .locator(".period-choice a, .summary-link, .chart-details summary")
          .evaluateAll((all) => all.map((item) => item.offsetHeight));
        assert.ok(Math.min(...heights) >= 43, `${width}: ${heights}`);
      }
    }
    await shot("uzun-320");
    await page.setViewportSize({ width: 1280, height: 720 });
  });

  await check("5,000 products and 20,000 movements stay quick", async () => {
    await clearStock();
    await admin.query(
      `insert into public.products (category_id, sku, name, minimum_stock)
       select $1, 'YK-' || i, 'Yük Ürünü ' || md5(i::text), i % 3
       from generate_series(1, 5000) i`,
      [devices],
    );
    // Half a year of rows, most of them inside the 30 days.
    await admin.query(
      `insert into public.stock_movements (request_id, product_id, created_by,
         movement_type, quantity, occurred_at, created_at)
       select gen_random_uuid(), ids[1 + i % 900], $1,
         case when i % 3 = 0 then 'out' else 'in' end, 1 + i % 5, at, at
       from (select array_agg(id order by sku) as ids from public.products) p,
         generate_series(1, 20000) i,
         lateral (select now() - case when i % 4 = 0 then i * interval '13 minutes'
           else i * interval '2 minutes' end as at) t`,
      [identities[0]],
    );
    await admin.query(
      `update public.products p set current_stock = greatest(0, m.stock)
       from (select product_id, sum(case when movement_type = 'out' then -quantity
               else quantity end) as stock
             from public.stock_movements group by product_id) m
       where m.product_id = p.id`,
    );
    await admin.query("analyze public.stock_movements");
    await admin.query("analyze public.products");
    for (const [name, url, length] of [
      ["sevenDays", panelUrl, 7],
      ["thirtyDays", monthUrl, 30],
    ]) {
      const times = [];
      let size = 0;
      for (let i = 0; i < 6; i++) {
        const start = performance.now();
        const answer = await fetch(url, { headers: { cookie: adminCookie } });
        const text = await answer.text();
        assert.match(text, /Eldeki toplam stok/);
        times.push(Math.round(performance.now() - start));
        size = text.length;
      }
      measurements[name] = times;
      measurements[`${name}Characters`] = size;
      console.log(name, times.join(" "), size);
      assert.ok(Math.max(...times.slice(1)) < 1000, `${name}: ${times}`);
      // Only totals travel, not the rows behind them.
      assert.ok(size < 200_000, `${name}: ${size}`);
      await open(url);
      assert.deepEqual(await read(), await expectedPanel(length));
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
      "analysis and order suggestions (D12)",
      "days in another time zone than Europe/Istanbul",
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
