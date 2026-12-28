import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { Pool } from "pg";
import { localConfig, localTarget } from "../src/lib/local/config.ts";
import { adminPool, createIdentity, provisioner } from "./lib/local-admin.mjs";

// D7-D9: opening stock, receipts, issues, corrections and history (T05-T11, T25)
// against real Next.js/PostgreSQL in the separate Test cluster.
// Credentials and cookies never enter evidence.
assert.equal(localTarget().name, "test", "Run through scripts/local-test.ps1.");
const config = localConfig();
const admin = await adminPool();
const app = new Pool({ ...config.database, ...config.app, max: 10 });
const output = "test-results/faz-9";
await mkdir(output, { recursive: true });
const url = `${config.origin}/hareketler`;
const MAX = 2147483647;
const LONG = "W".repeat(1000);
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
const stock = async (id) =>
  Number(
    (
      await admin.query(
        "select current_stock from public.products where id = $1",
        [id],
      )
    ).rows[0].current_stock,
  );
const movements = async (id) =>
  (
    await admin.query(
      "select * from public.stock_movements where product_id = $1 order by occurred_at, id",
      [id],
    )
  ).rows;
async function expectState(id, expectedStock, expectedMovements) {
  assert.equal(await stock(id), expectedStock);
  assert.equal((await movements(id)).length, expectedMovements);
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
    return { rowCount: result.rowCount, row: result.rows[0] };
  } catch (error) {
    await client.query("rollback");
    return { code: error.code, constraint: error.constraint };
  } finally {
    client.release();
  }
}
const record = (token, request, product, type, quantity, reason = null) =>
  asApp(token, "select * from public.record_stock_movement($1,$2,$3,$4,$5)", [
    request,
    product,
    type,
    quantity,
    reason,
  ]);
// Waits until `count` other connections are blocked on a lock at the same time.
async function waitForBlocked(count) {
  const deadline = Date.now() + 4000;
  for (;;) {
    const { rows } = await admin.query(
      "select count(distinct pid)::integer as count from pg_locks where not granted",
    );
    if (rows[0].count === count) return;
    assert.ok(Date.now() < deadline, `${rows[0].count} of ${count} waiting.`);
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}
// Holds the product row, starts `run`, and lets go once `count` requests wait.
async function whileLocked(product, count, run) {
  const lock = await admin.connect();
  try {
    await lock.query("begin");
    await lock.query("select 1 from public.products where id = $1 for update", [
      product,
    ]);
    const outcome = run();
    // Handled here too, so a failed wait does not leave a loose rejection.
    outcome.catch(() => {});
    await waitForBlocked(count);
    await lock.query("commit");
    return await outcome;
  } finally {
    await lock.query("rollback");
    lock.release();
  }
}
async function addProduct(sku, name) {
  const { rows } = await admin.query(
    `insert into public.products(category_id, sku, name, minimum_stock)
     select id, $1, $2, 15 from public.categories limit 1 returning id`,
    [sku, name],
  );
  return rows[0].id;
}
const setArchived = (id, archived) =>
  admin.query(
    "update public.products set archived_at = case when $2 then now() end where id = $1",
    [id, archived],
  );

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
    product: page.getByLabel("Ürün", { exact: true }),
    type: page.getByLabel("Hareket türü"),
    quantity: page.getByLabel("Miktar (adet)"),
    reason: page.locator("#hareket-aciklama"),
  };
  const save = page.getByRole("button", { name: "Hareketi kaydet" });
  const notice = page.locator("#hareket-sonuc");
  const requestId = page.locator('input[name="requestId"]');
  const problem = (control) =>
    control.locator("xpath=..").locator(".field-error");
  const preview = (label) =>
    page
      .locator(".summary-list > div")
      .filter({ hasText: label })
      .locator("dd");
  // One history row as [product, SKU, type, quantity, stock, reason, actor].
  const historyRows = page.locator(".data-table tbody tr");
  const history = (limit = 25) =>
    historyRows.evaluateAll(
      (rows, count) =>
        rows.slice(0, count).map((row) => {
          const cells = [...row.querySelectorAll("td")];
          const [, type, , reason, actor] = cells.map((c) => c.textContent);
          const [quantity, stock] = [...cells[2].querySelectorAll("span")].map(
            (part) => part.textContent,
          );
          const sku = row.querySelector(".sku").textContent;
          const product = row
            .querySelector("th")
            .textContent.slice(0, -sku.length)
            .trim();
          return [product, sku, type, quantity, stock, reason, actor];
        }),
      limit,
    );
  async function shot(name, fullPage = true) {
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `${output}/${name}.png`, fullPage });
  }
  async function fill({ product, type, quantity, reason }) {
    if (product !== undefined) await field.product.selectOption(product);
    if (type !== undefined) await field.type.selectOption(type);
    if (quantity !== undefined) await field.quantity.fill(quantity);
    if (reason !== undefined) await field.reason.fill(reason);
  }

  await check("anonymous visit goes to login", async () => {
    await page.goto(url);
    await expect(page).toHaveURL(/\/giris/);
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

  await check("without an active product the form is not offered", async () => {
    await page.goto(url);
    await expect(page.getByText("Etkin ürün yok")).toBeVisible();
    await expect(save).toHaveCount(0);
    await expect(page.getByText("Hareket geçmişi")).toHaveCount(0);
  });
  await admin.query("insert into public.categories(name) values ('Çevre')");
  const mouse = await addProduct("SM-1001", "Kablosuz Mouse");
  const cable = await addProduct("SM-1003", "USB-C Kablo");
  const stand = await addProduct("SM-1005", "Laptop Standı");
  const archived = await addProduct("SM-9000", "Eski Ürün");
  await setArchived(archived, true);

  const headset = await addProduct("SM-1004", "Bluetooth Kulaklık");
  const camera = await addProduct("SM-1006", "Web Kamerası");
  let corrected;
  await check("D9 stock 13 minus correction 2 gives 11", async () => {
    await page.goto(`${url}?urun=${camera}`);
    await expect(page.getByText("Henüz hareket yok")).toBeVisible();
    await fill({ type: "opening", quantity: "22" });
    await save.click();
    await expect(notice).toContainText("yeni stok 22 adet");
    await fill({ product: headset, type: "in", quantity: "20" });
    await fill({ reason: "Tedarikçi teslimatı" });
    await save.click();
    await expect(notice).toContainText("yeni stok 20 adet");
    await fill({ type: "out", quantity: "7", reason: "Mağazaya sevk" });
    await save.click();
    await expect(notice).toContainText("yeni stok 13 adet");
    const earlier = await movements(headset);

    await fill({ type: "adjustment_out", quantity: "2" });
    await expect(page.locator(".section-heading .badge")).toHaveText(
      "Düzeltme çıkışı",
    );
    await expect(
      page.getByLabel("Düzeltme gerekçesi (zorunlu)"),
    ).toHaveAttribute("required", "");
    await expect(preview("Mevcut stok")).toHaveText("13 adet");
    await expect(preview("Çıkarılacak miktar")).toHaveText("−2 adet");
    await expect(preview("Tahmini yeni stok")).toHaveText("11 adet");
    // Without a reason nothing is stored and the entered values stay.
    for (const reason of ["", "   "]) {
      await fill({ reason });
      await save.click();
      await expect(problem(field.reason)).toContainText(
        "Düzeltmenin gerekçesini yazın.",
      );
      await expect(field.reason).toBeFocused();
      await expect(field.quantity).toHaveValue("2");
      await expectState(headset, 13, 2);
    }
    for (const width of [1440, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await shot(`gerekce-hata-${width}`);
    }
    await page.setViewportSize({ width: 1280, height: 720 });
    // Another type does not need a reason, so the message disappears.
    await fill({ type: "out" });
    await expect(problem(field.reason)).toHaveCount(0);
    await fill({ type: "adjustment_out", reason: " Yıl sonu  sayım farkı " });

    corrected = { product: headset, id: await requestId.inputValue() };
    const posted = page.waitForRequest(
      (request) => request.method() === "POST",
    );
    await save.click();
    const request = await posted;
    corrected.body = request.postDataBuffer().toString("latin1");
    corrected.type = (await request.allHeaders())["content-type"];
    await expect(notice).toContainText(
      "Düzeltme çıkışı kaydedildi: “Bluetooth Kulaklık” (SM-1004), −2 adet. Önceki stok 13 adet, yeni stok 11 adet.",
    );
    await expectState(headset, 11, 3);
    const saved = await movements(headset);
    assert.deepEqual(saved.slice(0, 2), earlier);
    assert.equal(saved[2].movement_type, "adjustment_out");
    assert.equal(saved[2].quantity, "2");
    assert.equal(saved[2].reason, "Yıl sonu sayım farkı");
    assert.equal(saved[2].created_by, identities[0]);
    assert.equal(saved[2].request_id, corrected.id);

    await fill({ product: camera, type: "adjustment_in", quantity: "3" });
    await expect(preview("Tahmini yeni stok")).toHaveText("25 adet");
    await fill({ reason: "Rafta bulunan ürünler" });
    await save.click();
    await expect(notice).toContainText("Düzeltme girişi kaydedildi");
    await expectState(camera, 25, 2);
  });
  await check("D9 history shows every field of each movement", async () => {
    const expected = [
      [
        "Web Kamerası",
        "SM-1006",
        "Düzeltme girişi",
        "+3 adet",
        "22 → 25 adet",
        "Rafta bulunan ürünler",
      ],
      [
        "Bluetooth Kulaklık",
        "SM-1004",
        "Düzeltme çıkışı",
        "−2 adet",
        "13 → 11 adet",
        "Yıl sonu sayım farkı",
      ],
      [
        "Bluetooth Kulaklık",
        "SM-1004",
        "Stok çıkışı",
        "−7 adet",
        "20 → 13 adet",
        "Mağazaya sevk",
      ],
      [
        "Bluetooth Kulaklık",
        "SM-1004",
        "Stok girişi",
        "+20 adet",
        "0 → 20 adet",
        "Tedarikçi teslimatı",
      ],
      [
        "Web Kamerası",
        "SM-1006",
        "Açılış stoğu",
        "+22 adet",
        "0 → 22 adet",
        "—",
      ],
    ].map((row) => [...row, email]);
    // The list is already updated by the save itself, without a reload.
    await expect(historyRows).toHaveCount(5);
    assert.deepEqual(await history(), expected);
    await page.goto(url);
    await expect(historyRows).toHaveCount(5);
    assert.deepEqual(await history(), expected);
    await expect(page.getByText("5 hareket", { exact: true })).toBeVisible();
    // Times are shown in Türkiye time, whatever the computer uses.
    const [newest] = (await movements(camera)).slice(-1);
    const shown = historyRows.first().locator("time");
    assert.equal(
      await shown.getAttribute("datetime"),
      newest.occurred_at.toISOString(),
    );
    const { rows } = await admin.query(
      "select to_char($1::timestamptz at time zone 'Europe/Istanbul', 'FMDD YYYY HH24:MI') as text",
      [newest.occurred_at],
    );
    const [day, year, clock] = rows[0].text.split(" ");
    assert.match(
      await shown.textContent(),
      new RegExp(`^${day} \\p{L}+ ${year},? ${clock}$`, "u"),
    );
    // Nothing in the list can change or remove a stored movement.
    await expect(
      page.locator(".data-table").locator("a, button, input, select"),
    ).toHaveCount(0);
    for (const width of [1440, 1024, 768, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${url}?urun=${headset}`);
      await expect(historyRows).toHaveCount(5);
      await fill({ type: "adjustment_out", quantity: "2" });
      await fill({ reason: "Yıl sonu sayım farkı" });
      await shot(`gecmis-${width}`);
    }
    await page.setViewportSize({ width: 1280, height: 720 });
  });

  await check("every empty field is explained beside it", async () => {
    await page.goto(url);
    await expect(field.product.locator("option")).toHaveCount(6);
    await expect(field.type.locator("option")).toHaveText([
      "Tür seçin",
      "Stok girişi",
      "Stok çıkışı",
      "Düzeltme girişi",
      "Düzeltme çıkışı",
      "Açılış stoğu",
    ]);
    await save.click();
    await expect(notice).toContainText("Hareket kaydedilmedi");
    for (const key of ["product", "type", "quantity"])
      await expect(problem(field[key])).toBeVisible();
    await expect(problem(field.reason)).toHaveCount(0);
    await expect(field.product).toBeFocused();
  });
  await check("T04/T10 invalid quantities are refused", async () => {
    await fill({ product: mouse, type: "in", reason: "Deneme" });
    for (const [quantity, text] of [
      ["0", "en az 1 adet"],
      ["-5", "Negatif değer"],
      ["1,5", "tam sayı"],
      ["1.5", "tam sayı"],
      ["1.000", "tam sayı"],
      ["1e3", "tam sayı"],
      ["2147483648", "2.147.483.647"],
    ]) {
      // An issue follows the same quantity rules as a receipt.
      await fill({ type: "out", quantity });
      await expect(preview("Tahmini yeni stok")).toHaveText("—");
      await save.click();
      await expect(problem(field.quantity)).toContainText(text);
      await fill({ type: "in", quantity });
      await expect(preview("Tahmini yeni stok")).toHaveText("—");
      await save.click();
      await expect(problem(field.quantity)).toContainText(text);
      // Entered values survive a refusal.
      await expect(field.quantity).toHaveValue(quantity);
      await expect(field.quantity).toBeEnabled();
      await expect(field.product).toHaveValue(mouse);
      await expect(field.type).toHaveValue("in");
      await expect(field.reason).toHaveValue("Deneme");
    }
    await shot("miktar-hata-1280");
    await expectState(mouse, 0, 0);
  });

  let first;
  await check("stock 0 plus 20 gives 20 and one movement", async () => {
    await page.goto(`${url}?urun=${mouse}`);
    await expect(field.product).toHaveValue(mouse);
    await fill({
      type: "in",
      quantity: "20",
      reason: "  Tedarikçi  teslimatı ",
    });
    await expect(preview("Mevcut stok")).toHaveText("0 adet");
    await expect(preview("Eklenecek miktar")).toHaveText("+20 adet");
    await expect(preview("Tahmini yeni stok")).toHaveText("20 adet");
    first = { id: await requestId.inputValue() };
    const posted = page.waitForRequest(
      (request) => request.method() === "POST",
    );
    const before = Date.now();
    await save.click();
    const request = await posted;
    first.headers = await request.allHeaders();
    first.body = request.postDataBuffer().toString("latin1");
    await expect(notice).toContainText(
      "Stok girişi kaydedildi: “Kablosuz Mouse” (SM-1001), +20 adet. Önceki stok 0 adet, yeni stok 20 adet.",
    );
    await expect(notice).toBeFocused();
    await expect(preview("Mevcut stok")).toHaveText("20 adet");
    await expect(field.quantity).toHaveValue("");
    assert.notEqual(await requestId.inputValue(), first.id);
    await expectState(mouse, 20, 1);
    const [saved] = await movements(mouse);
    assert.equal(saved.request_id, first.id);
    assert.equal(saved.created_by, identities[0]);
    assert.equal(saved.movement_type, "in");
    assert.equal(saved.quantity, "20");
    assert.equal(saved.reason, "Tedarikçi teslimatı");
    assert.ok(Math.abs(saved.occurred_at - before) < 10000);
    assert.deepEqual(saved.occurred_at, saved.created_at);
    await page.goto(`${config.origin}/urunler`);
    await expect(
      page.getByRole("row").filter({ hasText: "SM-1001" }),
    ).toContainText("20 adet");
  });

  // Replays the browser's own request, optionally with other content.
  const { cookie: adminCookie, ...replayHeaders } = Object.fromEntries(
    Object.entries(first.headers).filter(
      ([key]) => !key.startsWith(":") && key !== "content-length",
    ),
  );
  const replay = async (headers, change = (body) => body) => {
    const response = await fetch(first.headers.referer ?? url, {
      method: "POST",
      redirect: "manual",
      headers: { ...replayHeaders, ...headers },
      body: Buffer.from(change(first.body), "latin1"),
    });
    return response.text();
  };
  const asAdmin = { cookie: adminCookie };

  await check("T08 repeated request does not add stock again", async () => {
    for (let i = 0; i < 2; i++)
      assert.match(await replay(asAdmin), /daha önce kaydedilmişti/);
    await expectState(mouse, 20, 1);
    const again = await record(
      adminToken,
      first.id,
      mouse,
      "in",
      20,
      "Tedarikçi teslimatı",
    );
    assert.deepEqual(again.row, { stock_after: "20", replayed: true });
    await expectState(mouse, 20, 1);
  });
  await check("T08 five simultaneous equal requests count once", async () => {
    const id = randomUUID();
    const answers = await Promise.all(
      Array.from({ length: 5 }, () =>
        replay(asAdmin, (body) => body.replaceAll(first.id, id)),
      ),
    );
    assert.equal(
      answers.filter((text) => /Stok girişi kaydedildi/.test(text)).length,
      1,
    );
    assert.equal(
      answers.filter((text) => /daha önce kaydedilmişti/.test(text)).length,
      4,
    );
    await expectState(mouse, 40, 2);
  });
  await check("T09 same id with other content is refused", async () => {
    const changed = first.body.replace(
      /(name="[^"]*quantity"\r\n\r\n)20\r\n/,
      "$1999\r\n",
    );
    assert.notEqual(changed, first.body);
    assert.match(
      await replay(asAdmin, () => changed),
      /farklı bilgilerle zaten kaydedilmiş/,
    );
    const reason = "Tedarikçi teslimatı";
    for (const args of [
      [mouse, "in", 21, reason],
      [mouse, "opening", 20, reason],
      [mouse, "in", 20, null],
      [mouse, "in", 20, "Başka"],
      [cable, "in", 20, reason],
      [randomUUID(), "in", 20, reason],
      [null, null, null, null],
    ])
      assert.deepEqual(await record(adminToken, first.id, ...args), {
        code: "23505",
        constraint: "stock_movements_request_key",
      });
    await expectState(mouse, 40, 2);
    await expectState(cable, 0, 0);
  });
  await check("T09 simultaneous same id on two products", async () => {
    const id = randomUUID();
    const results = await Promise.all(
      [cable, stand].map((product) => record(adminToken, id, product, "in", 5)),
    );
    assert.deepEqual(results.map((item) => item.constraint ?? "ok").sort(), [
      "ok",
      "stock_movements_request_key",
    ]);
    assert.equal((await stock(cable)) + (await stock(stand)), 5);
    assert.equal(
      (await movements(cable)).length + (await movements(stand)).length,
      1,
    );
  });
  await check("T09 conflict in the form explains the next step", async () => {
    await page.goto(`${url}?urun=${mouse}`);
    await fill({ type: "in", quantity: "3" });
    await requestId.evaluate((input, id) => {
      input.value = id;
    }, first.id);
    await save.click();
    await expect(notice).toContainText("farklı bilgilerle zaten kaydedilmiş");
    await expectState(mouse, 40, 2);
    await expect(field.quantity).toHaveValue("3");
    await save.click();
    await expect(notice).toContainText("yeni stok 43 adet");
    await expectState(mouse, 43, 3);
  });

  const lamp = await addProduct("SM-2000", "Masa Lambası");
  await check("opening stock is only a product's first movement", async () => {
    await page.goto(`${url}?urun=${lamp}`);
    const stale = await context.newPage();
    await stale.goto(`${url}?urun=${lamp}`);
    await stale.getByLabel("Hareket türü").selectOption("opening");
    await stale.getByLabel("Miktar (adet)").fill("7");
    await fill({ type: "opening", quantity: "22" });
    await save.click();
    await expect(notice).toContainText("Açılış stoğu kaydedildi");
    await expect(notice).toContainText("yeni stok 22 adet");
    await expect(
      field.type.locator("option", { hasText: "Açılış stoğu" }),
    ).toBeDisabled();
    // A second window still showing the old state.
    await stale.getByRole("button", { name: "Hareketi kaydet" }).click();
    await expect(stale.locator("#hareket-tur-hata")).toContainText(
      "yalnız ilk hareket",
    );
    await stale.close();
    for (const product of [lamp, mouse])
      assert.equal(
        (await record(adminToken, randomUUID(), product, "opening", 1))
          .constraint,
        "stock_movements_opening_first",
      );
    await expectState(lamp, 22, 1);
    assert.equal((await movements(lamp))[0].movement_type, "opening");
  });
  await check("T10 archived or missing product is refused", async () => {
    for (const [product, text] of [
      [await addProduct("SM-3000", "Arşivlenecek"), "Bu ürün arşivlenmiş"],
      [await addProduct("SM-3001", "Silinecek"), "Ürün bulunamadı"],
    ]) {
      await page.goto(`${url}?urun=${product}`);
      await fill({ type: "in", quantity: "4" });
      if (text.includes("arşiv")) await setArchived(product, true);
      else
        await admin.query("delete from public.products where id = $1", [
          product,
        ]);
      await save.click();
      await expect(problem(field.product)).toContainText(text);
      await expect(field.product).toHaveValue("");
    }
    assert.deepEqual(
      await record(adminToken, randomUUID(), archived, "in", 4),
      { code: "23514", constraint: "stock_movements_product_active" },
    );
    await expectState(archived, 0, 0);
    // The address cannot preselect an archived product either.
    await page.goto(`${url}?urun=${archived}`);
    await expect(field.product).toHaveValue("");
  });
  await check("a finished request still answers after archiving", async () => {
    await setArchived(lamp, true);
    const [{ request_id }] = await movements(lamp);
    assert.deepEqual(
      (await record(adminToken, request_id, lamp, "opening", 22)).row,
      { stock_after: "22", replayed: true },
    );
    await setArchived(lamp, false);
  });

  await check("movement is undone when the balance is refused", async () => {
    await page.goto(`${url}?urun=${lamp}`);
    await fill({ type: "in", quantity: String(MAX) });
    await save.click();
    await expect(problem(field.quantity)).toContainText("sınırını aşıyor");
    assert.equal(
      (await record(adminToken, randomUUID(), lamp, "in", MAX)).constraint,
      "products_stock_valid",
    );
    await expectState(lamp, 22, 1);
    // The exact limit is still allowed, and undone again as a fixture.
    const client = await admin.connect();
    try {
      await client.query("begin");
      await client.query(
        "select set_config('stockmind.session_token', $1, true)",
        [adminToken],
      );
      const { rows } = await client.query(
        "select stock_after from public.record_stock_movement($1,$2,'in',$3)",
        [randomUUID(), lamp, MAX - 22],
      );
      assert.equal(rows[0].stock_after, String(MAX));
    } finally {
      await client.query("rollback");
      client.release();
    }
    await expectState(lamp, 22, 1);
  });
  await check("both writes are undone when the commit fails", async () => {
    // Fires after the movement and the balance have both been written.
    await admin.query(`create function public.stockmind_test_fail() returns trigger
      language plpgsql as $$ begin
        if (select current_stock from public.products where id = new.product_id) <> 31
        then raise exception 'balance was not written before the failure'; end if;
        raise exception using errcode = 'XX901', message = 'test failure';
      end $$`);
    await admin.query(`create constraint trigger stockmind_test_fail
      after insert on public.stock_movements deferrable initially deferred
      for each row execute function public.stockmind_test_fail()`);
    await admin.query(
      "grant execute on function public.stockmind_test_fail() to authenticated",
    );
    assert.equal(
      (await record(adminToken, randomUUID(), lamp, "in", 9)).code,
      "XX901",
    );
    await expectState(lamp, 22, 1);
    await page.goto(`${url}?urun=${lamp}`);
    await fill({ type: "in", quantity: "9" });
    const id = await requestId.inputValue();
    await save.click();
    await expect(notice).toContainText("sonucu doğrulanamadı");
    await expectState(lamp, 22, 1);
    await admin.query("drop function public.stockmind_test_fail() cascade");
    // The same id is kept, so trying again is safe.
    assert.equal(await requestId.inputValue(), id);
    await expect(field.quantity).toHaveValue("9");
    await save.click();
    await expect(notice).toContainText("yeni stok 31 adet");
    await expectState(lamp, 31, 2);
  });
  await check("lost answer after saving does not count twice", async () => {
    await page.goto(`${url}?urun=${lamp}`);
    await fill({ type: "in", quantity: "4" });
    await page.route("**/hareketler*", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      await route.fetch();
      await route.abort("connectionreset");
    });
    await save.click();
    await expect(notice).toContainText("sonucu doğrulanamadı");
    await expect(notice).toBeFocused();
    await expectState(lamp, 35, 3);
    await shot("sonuc-belirsiz-1280");
    await page.unroute("**/hareketler*");
    await save.click();
    await expect(notice).toContainText("ikinci kez eklenmedi");
    await expect(notice).toContainText("güncel stoğu 35 adet");
    await expectState(lamp, 35, 3);
  });
  await check("ten simultaneous receipts are all counted", async () => {
    const before = await stock(cable);
    const count = (await movements(cable)).length;
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        record(adminToken, randomUUID(), cable, "in", i + 1),
      ),
    );
    assert.ok(results.every((item) => item.row?.replayed === false));
    await expectState(cable, before + 55, count + 10);
    // Stored order equals the order in which the balance changed.
    let running = before;
    const seen = new Map(
      results.map((item, i) => [String(i + 1), Number(item.row.stock_after)]),
    );
    for (const item of (await movements(cable)).slice(count)) {
      running += Number(item.quantity);
      assert.equal(running, seen.get(item.quantity));
    }
  });
  await check("receipt waits for a simultaneous archive", async () => {
    const archiving = await admin.connect();
    try {
      await archiving.query("begin");
      await archiving.query(
        "update public.products set archived_at = now() where id = $1",
        [stand],
      );
      const before = (await movements(stand)).length;
      const outcome = record(adminToken, randomUUID(), stand, "in", 5);
      const deadline = Date.now() + 4000;
      while (
        !(
          await archiving.query(
            "select 1 from pg_locks where not granted and pid <> pg_backend_pid()",
          )
        ).rowCount
      ) {
        assert.ok(Date.now() < deadline, "Receipt did not wait.");
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      await archiving.query("commit");
      assert.equal(
        (await outcome).constraint,
        "stock_movements_product_active",
      );
      assert.equal((await movements(stand)).length, before);
    } finally {
      await archiving.query("rollback");
      archiving.release();
    }
  });

  // D8: issues. Each check uses its own product with a known stock.
  let serial = 0;
  async function withStock(quantity, name = "Çıkış Ürünü") {
    const id = await addProduct(
      `SM-8${String(++serial).padStart(3, "0")}`,
      name,
    );
    if (quantity)
      assert.equal(
        (await record(adminToken, randomUUID(), id, "in", quantity)).row
          .stock_after,
        String(quantity),
      );
    return id;
  }
  const sufficient = "stock_movements_stock_sufficient";
  const outcomes = (results) =>
    results.map((item) => item.constraint ?? "ok").sort();

  let issued;
  const reissue = (headers, change = (body) => body) =>
    replay({ "content-type": issued.type, ...headers }, () =>
      change(issued.body),
    );
  await check("T05 0 plus 20 minus 7 gives 13 and two movements", async () => {
    const id = await withStock(0, "Kulaklık");
    await page.goto(`${url}?urun=${id}`);
    await fill({ type: "in", quantity: "20" });
    await expect(page.locator(".section-heading .badge")).toHaveText(
      "Stok girişi",
    );
    await save.click();
    await expect(notice).toContainText("yeni stok 20 adet");
    await fill({ type: "out", quantity: "7", reason: "Mağazaya sevk" });
    await expect(page.locator(".section-heading .badge")).toHaveText(
      "Stok çıkışı",
    );
    await expect(preview("Mevcut stok")).toHaveText("20 adet");
    await expect(preview("Çıkarılacak miktar")).toHaveText("−7 adet");
    await expect(preview("Tahmini yeni stok")).toHaveText("13 adet");
    issued = { product: id, id: await requestId.inputValue() };
    const posted = page.waitForRequest(
      (request) => request.method() === "POST",
    );
    await save.click();
    const request = await posted;
    issued.body = request.postDataBuffer().toString("latin1");
    // The multipart boundary belongs to this body, not to the first request.
    issued.type = (await request.allHeaders())["content-type"];
    await expect(notice).toContainText(
      "Stok çıkışı kaydedildi: “Kulaklık” (SM-8001), −7 adet. Önceki stok 20 adet, yeni stok 13 adet.",
    );
    await expect(notice).toBeFocused();
    await expect(preview("Mevcut stok")).toHaveText("13 adet");
    await expectState(id, 13, 2);
    const saved = await movements(id);
    assert.deepEqual(
      saved.map((item) => [item.movement_type, item.quantity, item.reason]),
      [
        ["in", "20", null],
        ["out", "7", "Mağazaya sevk"],
      ],
    );
    assert.equal(saved[1].request_id, issued.id);
    assert.equal(saved[1].created_by, identities[0]);
    await page.goto(`${config.origin}/urunler`);
    await expect(
      page.getByRole("row").filter({ hasText: "SM-8001" }),
    ).toContainText("13 adet");
  });
  await check(
    "T06 stock 5 minus 8 is refused and nothing changes",
    async () => {
      const id = await withStock(5, "HDMI Kablo");
      const before = await movements(id);
      await page.goto(`${url}?urun=${id}`);
      await fill({ type: "out", quantity: "8", reason: "Mağazaya sevk" });
      await expect(preview("Tahmini yeni stok")).toHaveText("Yetersiz stok");
      await expect(page.getByText("en fazla 5 adet çıkış")).toBeVisible();
      // The preview only informs; the refusal comes from the server.
      await save.click();
      await expect(notice).toContainText(
        "Yetersiz stok. Stok çıkışı kaydedilmedi; mevcut stok 5 adet.",
      );
      await expect(problem(field.quantity)).toContainText(
        "Mevcut stok 5 adet olduğundan 8 adet çıkış yapılamaz.",
      );
      await expect(field.quantity).toBeFocused();
      await expect(field.quantity).toHaveValue("8");
      await expect(field.type).toHaveValue("out");
      await page.setViewportSize({ width: 1440, height: 900 });
      await shot("yetersiz-1440");
      await page.setViewportSize({ width: 1280, height: 720 });
      for (const quantity of [6, 8, MAX])
        assert.deepEqual(
          await record(adminToken, randomUUID(), id, "out", quantity),
          { code: "23514", constraint: sufficient },
        );
      assert.equal(await stock(id), 5);
      assert.deepEqual(await movements(id), before);
      // Correcting the quantity in the same form works, down to exactly 0.
      await fill({ quantity: "5" });
      await save.click();
      await expect(notice).toContainText("yeni stok 0 adet");
      await expectState(id, 0, 2);
      await fill({ type: "out", quantity: "1" });
      await save.click();
      await expect(problem(field.quantity)).toContainText("stoğu 0 adet");
      await expectState(id, 0, 2);
    },
  );
  await check("T06 outdated preview does not decide", async () => {
    const id = await withStock(5);
    await page.goto(`${url}?urun=${id}`);
    await fill({ type: "out", quantity: "4" });
    await expect(preview("Tahmini yeni stok")).toHaveText("1 adet");
    await record(adminToken, randomUUID(), id, "out", 3);
    await save.click();
    await expect(notice).toContainText("mevcut stok 2 adet");
    // The refusal also refreshes the stock shown in the form.
    await expect(preview("Mevcut stok")).toHaveText("2 adet");
    await expect(preview("Tahmini yeni stok")).toHaveText("Yetersiz stok");
    await expectState(id, 2, 2);
  });

  await check("T07 two real simultaneous DB requests: one wins", async () => {
    const id = await withStock(5);
    const requests = [randomUUID(), randomUUID()];
    const results = await whileLocked(id, 2, () =>
      Promise.all(
        requests.map((request) => record(adminToken, request, id, "out", 4)),
      ),
    );
    assert.deepEqual(outcomes(results), ["ok", sufficient]);
    assert.equal(results.find((item) => item.row).row.stock_after, "1");
    await expectState(id, 1, 2);
    // Only the winner is stored; the loser left no record behind.
    const winner = requests[results.findIndex((item) => item.row)];
    assert.equal((await movements(id))[1].request_id, winner);
    // Sending the loser again is judged anew and refused again.
    const loser = requests.find((request) => request !== winner);
    assert.equal(
      (await record(adminToken, loser, id, "out", 4)).constraint,
      sufficient,
    );
    await expectState(id, 1, 2);
  });
  await check("T07 thirty races without a prepared lock", async () => {
    for (let round = 0; round < 30; round++) {
      const id = await withStock(5);
      const results = await Promise.all(
        [1, 2].map(() => record(adminToken, randomUUID(), id, "out", 4)),
      );
      assert.deepEqual(outcomes(results), ["ok", sufficient]);
      await expectState(id, 1, 2);
    }
  });
  await check("T07 two open sessions in the application", async () => {
    const id = await withStock(5, "Son Ürün");
    const second = await browser.newContext();
    try {
      const other = await second.newPage();
      other.setDefaultTimeout(8000);
      await other.goto(url);
      await other.getByLabel("E-posta adresi").fill(email);
      await other.getByLabel("Şifre", { exact: true }).fill(password);
      await other
        .getByRole("button", { name: "Giriş yap", exact: true })
        .click();
      await expect(other).toHaveURL(`${config.origin}/`);
      const { rowCount } = await admin.query(
        'select from stockmind_auth.session where "userId" = $1',
        [identities[0]],
      );
      assert.equal(rowCount, 2);
      const windows = [page, other];
      for (const window of windows) {
        await window.goto(`${url}?urun=${id}`);
        await window.getByLabel("Hareket türü").selectOption("out");
        await window.getByLabel("Miktar (adet)").fill("4");
      }
      await whileLocked(id, 2, () =>
        Promise.all(
          windows.map((window) =>
            window.getByRole("button", { name: "Hareketi kaydet" }).click(),
          ),
        ),
      );
      const texts = [];
      for (const window of windows) {
        const result = window.locator("#hareket-sonuc");
        await expect(result).toBeVisible();
        texts.push(await result.textContent());
      }
      texts.sort();
      assert.match(texts[0], /Stok çıkışı kaydedildi.*yeni stok 1 adet/);
      assert.match(texts[1], /Yetersiz stok.*mevcut stok 1 adet/);
      await expectState(id, 1, 2);
    } finally {
      await second.close();
    }
  });
  await check("ten simultaneous issues never go below zero", async () => {
    const id = await withStock(4);
    const results = await whileLocked(id, 10, () =>
      Promise.all(
        Array.from({ length: 10 }, () =>
          record(adminToken, randomUUID(), id, "out", 1),
        ),
      ),
    );
    assert.deepEqual(
      results
        .filter((item) => item.row)
        .map((item) => item.row.stock_after)
        .sort(),
      ["0", "1", "2", "3"],
    );
    assert.equal(
      results.filter((item) => item.constraint === sufficient).length,
      6,
    );
    await expectState(id, 0, 5);
  });
  await check("mixed receipts and issues keep a correct order", async () => {
    const id = await withStock(100);
    const plan = Array.from({ length: 10 }, (_, i) => ({
      request: randomUUID(),
      type: i % 2 ? "out" : "in",
      quantity: i + 1,
    }));
    const results = await whileLocked(id, 10, () =>
      Promise.all(
        plan.map((item) =>
          record(adminToken, item.request, id, item.type, item.quantity),
        ),
      ),
    );
    await expectState(id, 95, 11);
    let running = 100;
    for (const item of (await movements(id)).slice(1)) {
      running += (item.movement_type === "out" ? -1 : 1) * item.quantity;
      const index = plan.findIndex((p) => p.request === item.request_id);
      assert.equal(running, Number(results[index].row.stock_after));
    }
  });

  await check("T08 repeated issue lowers the stock once", async () => {
    for (let i = 0; i < 2; i++)
      assert.match(await reissue(asAdmin), /daha önce kaydedilmişti/);
    await expectState(issued.product, 13, 2);
    const id = randomUUID();
    const answers = await Promise.all(
      Array.from({ length: 5 }, () =>
        reissue(asAdmin, (body) => body.replaceAll(issued.id, id)),
      ),
    );
    assert.equal(
      answers.filter((text) => /Stok çıkışı kaydedildi/.test(text)).length,
      1,
    );
    assert.equal(
      answers.filter((text) => /daha önce kaydedilmişti/.test(text)).length,
      4,
    );
    await expectState(issued.product, 6, 3);
    // A finished issue is not called "insufficient" once the stock is gone.
    const last = await withStock(5);
    const request = randomUUID();
    await record(adminToken, request, last, "out", 5);
    assert.deepEqual((await record(adminToken, request, last, "out", 5)).row, {
      stock_after: "0",
      replayed: true,
    });
    await expectState(last, 0, 2);
  });
  await check("T09 same id with another issue is refused", async () => {
    const before = await movements(issued.product);
    const changed = issued.body.replace(
      /(name="[^"]*quantity"\r\n\r\n)7\r\n/,
      "$12\r\n",
    );
    assert.notEqual(changed, issued.body);
    assert.match(
      await reissue(asAdmin, () => changed),
      /farklı bilgilerle zaten kaydedilmiş/,
    );
    const reason = "Mağazaya sevk";
    for (const args of [
      [issued.product, "out", 2, reason],
      [issued.product, "out", 999, reason],
      [issued.product, "in", 7, reason],
      [issued.product, "out", 7, null],
      [mouse, "out", 7, reason],
    ])
      assert.deepEqual(await record(adminToken, issued.id, ...args), {
        code: "23505",
        constraint: "stock_movements_request_key",
      });
    // The first result is untouched and still answers its own content.
    assert.deepEqual(await movements(issued.product), before);
    assert.equal(await stock(issued.product), 6);
    assert.deepEqual(
      (await record(adminToken, issued.id, issued.product, "out", 7, reason))
        .row,
      { stock_after: "6", replayed: true },
    );
  });
  await check("T09 simultaneous same id, two different issues", async () => {
    const id = await withStock(9);
    const request = randomUUID();
    const results = await whileLocked(id, 2, () =>
      Promise.all(
        [2, 3].map((quantity) =>
          record(adminToken, request, id, "out", quantity),
        ),
      ),
    );
    assert.deepEqual(outcomes(results), ["ok", "stock_movements_request_key"]);
    const saved = await movements(id);
    assert.equal(saved.length, 2);
    assert.equal(await stock(id), 9 - Number(saved[1].quantity));
  });
  await check("T10 issue with bad quantity or archived product", async () => {
    const id = await withStock(5);
    for (const quantity of [0, -5, "1.5", "NaN", "Infinity", MAX + 1])
      assert.equal(
        (await record(adminToken, randomUUID(), id, "out", quantity))
          .constraint,
        "stock_movements_quantity_valid",
        String(quantity),
      );
    await page.goto(`${url}?urun=${id}`);
    await fill({ type: "out", quantity: "4" });
    await setArchived(id, true);
    await save.click();
    await expect(problem(field.product)).toContainText("Bu ürün arşivlenmiş");
    // Archived is the reason given even when the stock is also too low.
    for (const quantity of [4, 50])
      assert.deepEqual(
        await record(adminToken, randomUUID(), id, "out", quantity),
        { code: "23514", constraint: "stock_movements_product_active" },
      );
    await expectState(id, 5, 1);
  });
  await check("T11 issue rules cannot be bypassed", async () => {
    const id = await withStock(5);
    for (const sql of [
      `update public.products set current_stock = 0 where id = '${id}'`,
      `insert into public.stock_movements(request_id, product_id, created_by, movement_type, quantity)
        values (gen_random_uuid(), '${id}', '${identities[0]}', 'out', 5)`,
      "delete from public.stock_movements where movement_type = 'out'",
    ])
      assert.equal((await asApp(adminToken, sql)).code, "42501", sql);
    for (const token of ["", outsiderToken])
      assert.equal(
        (await record(token, randomUUID(), id, "out", 1)).code,
        "42501",
      );
    const request = randomUUID();
    const fresh = (body) =>
      body
        .replaceAll(issued.id, request)
        .replace(/(name="[^"]*quantity"\r\n\r\n)7\r\n/, "$12\r\n");
    const before = await stock(issued.product);
    await reissue({}, fresh);
    await reissue({ cookie: outsiderCookie }, fresh);
    await reissue({ ...asAdmin, origin: "http://evil.example" }, fresh);
    assert.equal(await stock(issued.product), before);
    // Positive control: the same request does work for the permitted admin.
    assert.match(await reissue(asAdmin, fresh), /Stok çıkışı kaydedildi/);
    assert.equal(await stock(issued.product), before - 2);
    await expectState(id, 5, 1);
    // The table constraint alone also refuses a negative balance.
    await assert.rejects(
      admin.query(
        "update public.products set current_stock = -1 where id = $1",
        [id],
      ),
      { constraint: "products_stock_valid" },
    );
  });
  await check("failed or unanswered issue stays consistent", async () => {
    const id = await withStock(9);
    await admin.query(`create function public.stockmind_test_fail() returns trigger
      language plpgsql as $$ begin
        if (select current_stock from public.products where id = new.product_id) <> 5
        then raise exception 'balance was not written before the failure'; end if;
        raise exception using errcode = 'XX901', message = 'test failure';
      end $$`);
    await admin.query(`create constraint trigger stockmind_test_fail
      after insert on public.stock_movements deferrable initially deferred
      for each row execute function public.stockmind_test_fail()`);
    await admin.query(
      "grant execute on function public.stockmind_test_fail() to authenticated",
    );
    assert.equal(
      (await record(adminToken, randomUUID(), id, "out", 4)).code,
      "XX901",
    );
    await expectState(id, 9, 1);
    await admin.query("drop function public.stockmind_test_fail() cascade");
    // The issue is stored, but its answer is lost.
    await page.goto(`${url}?urun=${id}`);
    await fill({ type: "out", quantity: "4" });
    await page.route("**/hareketler*", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      await route.fetch();
      await route.abort("connectionreset");
    });
    await save.click();
    await expect(notice).toContainText("sonucu doğrulanamadı");
    await expectState(id, 5, 2);
    await page.unroute("**/hareketler*");
    await save.click();
    await expect(notice).toContainText("ikinci kez eklenmedi");
    await expect(notice).toContainText("güncel stoğu 5 adet");
    await expectState(id, 5, 2);
  });

  // D9: corrections use the same path, so they must meet the same rules.
  const reasonRequired = "stock_movements_adjustment_reason_required";
  const recorrect = (headers, change = (body) => body) =>
    replay({ "content-type": corrected.type, ...headers }, () =>
      change(corrected.body),
    );
  await check("T25 correction without a reason is refused", async () => {
    const id = await withStock(13);
    for (const type of ["adjustment_in", "adjustment_out"])
      for (const [reason, constraint] of [
        [null, reasonRequired],
        ["", "stock_movements_reason_valid"],
        ["  ", "stock_movements_reason_valid"],
      ])
        assert.deepEqual(
          await record(adminToken, randomUUID(), id, type, 2, reason),
          { code: "23514", constraint },
        );
    await expectState(id, 13, 1);
    // The browser's own request, with the reason emptied on the way.
    const request = randomUUID();
    const text = Buffer.from("Yıl sonu  sayım farkı").toString("latin1");
    const emptied = corrected.body
      .replaceAll(corrected.id, request)
      .replace(text, "");
    assert.ok(!emptied.includes(text));
    const before = await movements(corrected.product);
    assert.match(
      await recorrect(asAdmin, () => emptied),
      /Düzeltmenin gerekçesini yazın/,
    );
    assert.deepEqual(await movements(corrected.product), before);
  });
  await check("T25 stored movements cannot be changed or removed", async () => {
    const before = (
      await admin.query("select * from public.stock_movements order by id")
    ).rows;
    for (const sql of [
      "update public.stock_movements set quantity = 1",
      "update public.stock_movements set reason = 'x'",
      "update public.stock_movements set movement_type = 'in'",
      "delete from public.stock_movements",
      "truncate public.stock_movements",
    ]) {
      // The application role has no permission at all ...
      assert.equal((await asApp(adminToken, sql)).code, "42501", sql);
      // ... and the trigger stops even the database owner.
      await assert.rejects(admin.query(sql), { code: "23514" }, sql);
    }
    assert.deepEqual(
      (await admin.query("select * from public.stock_movements order by id"))
        .rows,
      before,
    );
  });
  await check("correction cannot make the stock negative", async () => {
    const id = await withStock(5, "Sayım Ürünü");
    await page.goto(`${url}?urun=${id}`);
    await fill({ type: "adjustment_out", quantity: "8", reason: "Sayım" });
    await expect(preview("Tahmini yeni stok")).toHaveText("Yetersiz stok");
    await save.click();
    await expect(notice).toContainText(
      "Yetersiz stok. Düzeltme çıkışı kaydedilmedi; mevcut stok 5 adet.",
    );
    await expect(field.quantity).toBeFocused();
    await expect(field.reason).toHaveValue("Sayım");
    for (const quantity of [6, MAX])
      assert.deepEqual(
        await record(
          adminToken,
          randomUUID(),
          id,
          "adjustment_out",
          quantity,
          "Sayım",
        ),
        { code: "23514", constraint: sufficient },
      );
    await expectState(id, 5, 1);
    // A correction and a normal issue compete for the same last items.
    const results = await whileLocked(id, 2, () =>
      Promise.all(
        ["adjustment_out", "out"].map((type) =>
          record(adminToken, randomUUID(), id, type, 4, "Sayım"),
        ),
      ),
    );
    assert.deepEqual(outcomes(results), ["ok", sufficient]);
    await expectState(id, 1, 2);
    // Down to exactly 0 is allowed.
    await record(adminToken, randomUUID(), id, "adjustment_out", 1, "Sayım");
    await expectState(id, 0, 3);
  });
  await check("T08 repeated correction counts once", async () => {
    for (let i = 0; i < 2; i++)
      assert.match(await recorrect(asAdmin), /daha önce kaydedilmişti/);
    await expectState(corrected.product, 11, 3);
    const id = randomUUID();
    const answers = await Promise.all(
      Array.from({ length: 5 }, () =>
        recorrect(asAdmin, (body) => body.replaceAll(corrected.id, id)),
      ),
    );
    assert.equal(
      answers.filter((text) => /Düzeltme çıkışı kaydedildi/.test(text)).length,
      1,
    );
    assert.equal(
      answers.filter((text) => /daha önce kaydedilmişti/.test(text)).length,
      4,
    );
    await expectState(corrected.product, 9, 4);
  });
  await check("T09 same id with another correction is refused", async () => {
    const before = await movements(corrected.product);
    const reason = "Yıl sonu sayım farkı";
    for (const args of [
      [headset, "adjustment_out", 3, reason],
      [headset, "adjustment_in", 2, reason],
      [headset, "out", 2, reason],
      [headset, "adjustment_out", 2, "Başka"],
      [headset, "adjustment_out", 2, null],
      [camera, "adjustment_out", 2, reason],
    ])
      assert.deepEqual(await record(adminToken, corrected.id, ...args), {
        code: "23505",
        constraint: "stock_movements_request_key",
      });
    assert.deepEqual(await movements(corrected.product), before);
    assert.equal(await stock(corrected.product), 9);
  });
  await check("T04/T10 correction with bad quantity or product", async () => {
    const id = await withStock(5);
    const types = ["adjustment_in", "adjustment_out"];
    for (const type of types)
      for (const quantity of [0, -5, "1.5", "NaN", "Infinity", MAX + 1])
        assert.equal(
          (await record(adminToken, randomUUID(), id, type, quantity, "Sayım"))
            .constraint,
          "stock_movements_quantity_valid",
          `${type} ${quantity}`,
        );
    assert.equal(
      (
        await record(
          adminToken,
          randomUUID(),
          id,
          "adjustment_in",
          MAX,
          "Sayım",
        )
      ).constraint,
      "products_stock_valid",
    );
    await page.goto(`${url}?urun=${id}`);
    await fill({ type: "adjustment_in", reason: "Sayım" });
    for (const quantity of ["0", "-2", "1,5"]) {
      await fill({ quantity });
      await save.click();
      await expect(problem(field.quantity)).toBeVisible();
      await expect(field.quantity).toHaveValue(quantity);
    }
    await fill({ quantity: "2" });
    await setArchived(id, true);
    await save.click();
    await expect(problem(field.product)).toContainText("Bu ürün arşivlenmiş");
    for (const type of types)
      assert.equal(
        (await record(adminToken, randomUUID(), id, type, 2, "Sayım"))
          .constraint,
        "stock_movements_product_active",
      );
    await expectState(id, 5, 1);
  });
  await check("T11 corrections and history need a permission", async () => {
    const id = await withStock(5);
    for (const token of ["", outsiderToken]) {
      assert.equal(
        (await record(token, randomUUID(), id, "adjustment_in", 1, "Sayım"))
          .code,
        "42501",
      );
      for (const source of [
        "public.stock_movements",
        "public.list_movement_actors()",
      ])
        assert.equal(
          (await asApp(token, `select * from ${source}`)).rowCount,
          0,
          source,
        );
    }
    assert.equal(
      (
        await asApp(
          adminToken,
          `insert into public.stock_movements(request_id, product_id, created_by, movement_type, quantity, reason)
            values (gen_random_uuid(), '${id}', '${identities[0]}', 'adjustment_in', 5, 'x')`,
        )
      ).code,
      "42501",
    );
    const request = randomUUID();
    const fresh = (body) => body.replaceAll(corrected.id, request);
    const before = await stock(corrected.product);
    await recorrect({}, fresh);
    await recorrect({ cookie: outsiderCookie }, fresh);
    await recorrect({ ...asAdmin, origin: "http://evil.example" }, fresh);
    assert.equal(await stock(corrected.product), before);
    await expectState(id, 5, 1);
    // Positive control: the same request does work for the permitted admin.
    assert.match(await recorrect(asAdmin, fresh), /Düzeltme çıkışı kaydedildi/);
    assert.equal(await stock(corrected.product), before - 2);
    for (const cookie of ["", outsiderCookie]) {
      const answer = await fetch(url, {
        headers: { cookie },
        redirect: "manual",
      });
      assert.doesNotMatch(await answer.text(), /SM-1004|Hareket geçmişi/);
    }
    // Only the names of permitted accounts, past ones included, are readable.
    assert.equal(
      (await asApp(adminToken, "select * from auth.users")).code,
      "42501",
    );
    const actors = async () =>
      (
        await asApp(
          adminToken,
          "select array_agg(email order by email) as list from public.list_movement_actors()",
        )
      ).row.list;
    assert.deepEqual(await actors(), [email]);
    await admin.query(
      "insert into public.allowed_users(user_id, is_active) values ($1, false)",
      [identities[1]],
    );
    assert.deepEqual(await actors(), [email, outsiderEmail].sort());
    await admin.query("delete from public.allowed_users where user_id = $1", [
      identities[1],
    ]);
    const { rows } = await admin.query(`select proname, prosecdef, proconfig,
        array(select grantee::regrole::text from aclexplode(proacl)
              where privilege_type = 'EXECUTE' and grantee <> proowner) as callers
      from pg_proc where proname in ('list_movement_actors', 'stock_movement_sign')
      order by proname`);
    assert.deepEqual(
      rows,
      [
        ["list_movement_actors", true],
        ["stock_movement_sign", false],
      ].map(([proname, prosecdef]) => ({
        proname,
        prosecdef,
        proconfig: ["search_path=pg_catalog, pg_temp"],
        callers: ["authenticated"],
      })),
    );
  });
  await check("failed or unanswered correction stays consistent", async () => {
    const id = await withStock(9);
    await page.goto(`${url}?urun=${id}`);
    await fill({ type: "adjustment_in", quantity: "4", reason: "Sayım" });
    await page.route("**/hareketler*", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      await route.fetch();
      await route.abort("connectionreset");
    });
    await save.click();
    await expect(notice).toContainText("sonucu doğrulanamadı");
    await expectState(id, 13, 2);
    await page.unroute("**/hareketler*");
    await save.click();
    await expect(notice).toContainText("ikinci kez eklenmedi");
    await expectState(id, 13, 2);
  });
  await check("history: newest 25, archived product, plain text", async () => {
    const id = await withStock(50, "Arşiv Geçmişi");
    const reason = '<b>Sayım</b> & "fark"';
    await record(adminToken, randomUUID(), id, "adjustment_out", 6, reason);
    await record(adminToken, randomUUID(), id, "adjustment_in", 1, "Sayım");
    await setArchived(id, true);
    await page.goto(url);
    await expect(historyRows).toHaveCount(25);
    const rows = await history();
    assert.deepEqual(
      rows.slice(0, 3).map((row) => [row[0], row[2], row[4], row[5]]),
      [
        ["Arşiv Geçmişi", "Düzeltme girişi", "44 → 45 adet", "Sayım"],
        ["Arşiv Geçmişi", "Düzeltme çıkışı", "50 → 44 adet", reason],
        ["Arşiv Geçmişi", "Stok girişi", "0 → 50 adet", "—"],
      ],
    );
    const { rows: stored } = await admin.query(
      `select p.sku, m.reason, count(*) over ()::integer as total
       from public.stock_movements m join public.products p on p.id = m.product_id
       order by m.occurred_at desc, m.id desc limit 25`,
    );
    assert.deepEqual(
      rows.map((row) => [row[1], row[5]]),
      stored.map((row) => [row.sku, row.reason ?? "—"]),
    );
    await expect(
      page.getByText(
        `Toplam ${stored[0].total.toLocaleString("tr-TR")} hareket içinden 1–25 arası gösteriliyor`,
      ),
    ).toBeVisible();
  });
  await check("corrections stay separate from consumption", async () => {
    // T19's data rule only; the analysis itself belongs to D12.
    const id = await withStock(20);
    await record(adminToken, randomUUID(), id, "out", 7);
    await record(adminToken, randomUUID(), id, "adjustment_out", 2, "Sayım");
    await record(adminToken, randomUUID(), id, "adjustment_in", 1, "Sayım");
    const { row } = await asApp(
      adminToken,
      "select sum(quantity) as used from public.stock_movements where product_id = $1 and movement_type = 'out'",
      [id],
    );
    assert.equal(row.used, "7");
    await expectState(id, 12, 4);
  });

  const permit = (active) =>
    admin.query(
      "update public.allowed_users set is_active = $2 where user_id = $1",
      [identities[0], active],
    );
  await check("direct requests need a permitted session", async () => {
    const before = await stock(mouse);
    const id = randomUUID();
    const fresh = (body) => body.replaceAll(first.id, id);
    await replay({}, fresh);
    await replay({ cookie: outsiderCookie }, fresh);
    await replay({ ...asAdmin, origin: "http://evil.example" }, fresh);
    await permit(false);
    await replay(asAdmin, fresh);
    await permit(true);
    assert.equal(await stock(mouse), before);
    // Positive control: the same request does work for the permitted admin.
    await replay(asAdmin, fresh);
    assert.equal(await stock(mouse), before + 20);
  });
  await check("form stops when permission is removed", async () => {
    const before = await stock(mouse);
    await page.goto(`${url}?urun=${mouse}`);
    await fill({ type: "in", quantity: "6" });
    await permit(false);
    await save.click();
    await expect(page).toHaveURL(/\/giris/);
    await permit(true);
    assert.equal(await stock(mouse), before);
  });
  await check("T11 the balance cannot be changed directly", async () => {
    const before = [await stock(mouse), (await movements(mouse)).length];
    for (const sql of [
      "update public.products set current_stock = 999",
      "update public.products set current_stock = current_stock + 1, name = name",
      "insert into public.products(category_id, sku, name, current_stock) select id, 'X', 'x', 5 from public.categories limit 1",
      `insert into public.stock_movements(request_id, product_id, created_by, movement_type, quantity)
        values (gen_random_uuid(), '${mouse}', '${identities[0]}', 'in', 5)`,
      "update public.stock_movements set quantity = 999",
      "delete from public.stock_movements",
      "truncate public.stock_movements",
    ])
      assert.equal((await asApp(adminToken, sql)).code, "42501", sql);
    // Extra fields in the browser request are ignored.
    await page.goto(`${url}?urun=${mouse}`);
    await fill({ type: "in", quantity: "1" });
    await page.evaluate(() => {
      for (const name of ["current_stock", "stock_after", "createdBy"]) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        input.value = "999";
        document.querySelector("form.page-stack").append(input);
      }
    });
    await save.click();
    await expect(notice).toContainText(
      `yeni stok ${(before[0] + 1).toLocaleString("tr-TR")} adet`,
    );
    await expectState(mouse, before[0] + 1, before[1] + 1);
  });
  await check("PostgreSQL function enforces role and rules", async () => {
    const before = [await stock(mouse), (await movements(mouse)).length];
    for (const token of ["", outsiderToken])
      assert.equal(
        (await record(token, randomUUID(), mouse, "in", 5)).code,
        "42501",
      );
    // A finished request must not reveal the stock to others either.
    assert.equal(
      (
        await record(
          outsiderToken,
          first.id,
          mouse,
          "in",
          20,
          "Tedarikçi teslimatı",
        )
      ).code,
      "42501",
    );
    await permit(false);
    assert.equal(
      (await record(adminToken, randomUUID(), mouse, "in", 5)).code,
      "42501",
    );
    await permit(true);
    for (const type of ["adjustment", "IN", "", null])
      assert.equal(
        (await record(adminToken, randomUUID(), mouse, type, 1, "x"))
          .constraint,
        "stock_movements_type_valid",
      );
    for (const quantity of [0, -5, "1.5", "NaN", "Infinity", MAX + 1])
      assert.equal(
        (await record(adminToken, randomUUID(), mouse, "in", quantity))
          .constraint,
        "stock_movements_quantity_valid",
        String(quantity),
      );
    for (const reason of ["", " x", "x".repeat(1001)])
      assert.equal(
        (await record(adminToken, randomUUID(), mouse, "in", 1, reason))
          .constraint,
        "stock_movements_reason_valid",
      );
    for (const args of [
      [null, mouse, "in", 1],
      [randomUUID(), mouse, "in", null],
      [randomUUID(), null, "in", 1],
    ])
      assert.equal((await record(adminToken, ...args)).code, "23502");
    assert.equal(
      (await record(adminToken, randomUUID(), randomUUID(), "in", 1))
        .constraint,
      "stock_movements_product_id_fkey",
    );
    const { rows } = await admin.query(`select prosecdef, proconfig,
        pg_get_userbyid(proowner) as owner,
        array(select grantee::regrole::text from aclexplode(proacl)
              where privilege_type = 'EXECUTE' and grantee <> proowner) as callers,
        exists (select 1 from aclexplode(proacl) where grantee = 0) as everyone
      from pg_proc where proname = 'record_stock_movement'`);
    assert.deepEqual(rows, [
      {
        prosecdef: true,
        proconfig: ["search_path=pg_catalog, pg_temp"],
        owner: "postgres",
        callers: ["authenticated"],
        everyone: false,
      },
    ]);
    // The app may not create temporary objects at all. Even if it could, real
    // decoys placed earlier in the caller's path are not used.
    await assert.rejects(app.query("create temp table tuzak (id integer)"), {
      code: "42501",
    });
    await admin.query(
      "grant temporary on database stockmind_dev to stockmind_app",
    );
    const client = await app.connect();
    try {
      await client.query("begin");
      // A cast to it inside a function would fail.
      for (const type of ["uuid", "numeric", "text"])
        await client.query(
          `create domain pg_temp.${type} as pg_catalog.${type} check (false)`,
        );
      await client.query(
        "create temp table products (like public.products) on commit drop",
      );
      await client.query(
        "create temp table stock_movements (like public.stock_movements) on commit drop",
      );
      await client.query("set local search_path = pg_temp, public");
      await client.query(
        "select set_config('stockmind.session_token', $1, true)",
        [adminToken],
      );
      const { rows: answer } = await client.query(
        "select stock_after from public.record_stock_movement($1,$2,'in',1)",
        [randomUUID(), mouse],
      );
      assert.equal(answer[0].stock_after, String(before[0] + 1));
      const decoy = await client.query("select from pg_temp.stock_movements");
      assert.equal(decoy.rowCount, 0);
      for (const type of ["uuid", "numeric", "text"])
        await client.query(`drop domain pg_temp.${type}`);
      await client.query("commit");
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
      await admin.query(
        "revoke temporary on database stockmind_dev from stockmind_app",
      );
    }
    await expectState(mouse, before[0] + 1, before[1] + 1);
  });
  await check(
    "locked form while saving; double click counts once",
    async () => {
      const before = [await stock(mouse), (await movements(mouse)).length];
      const lock = await admin.connect();
      try {
        await page.goto(`${url}?urun=${mouse}`);
        await fill({ type: "in", quantity: "2" });
        await lock.query("begin");
        await lock.query(
          "select 1 from public.products where id = $1 for update",
          [mouse],
        );
        // Two submits in one task, before React can disable the button.
        await save.evaluate((button) => {
          button.click();
          button.click();
        });
        await expect(
          page.getByRole("button", { name: "Kaydediliyor…" }),
        ).toBeDisabled();
        await expect(field.quantity).toBeDisabled();
        await lock.query("rollback");
        await expect(notice).toContainText(/yeni stok|ikinci kez eklenmedi/);
        await expect(save).toBeEnabled();
      } finally {
        await lock.query("rollback");
        lock.release();
      }
      await expectState(mouse, before[0] + 2, before[1] + 1);
    },
  );
  await check("keyboard-only receipt, issue and correction", async () => {
    const before = await stock(mouse);
    await page.goto(url);
    await expect(field.product).toBeVisible();
    await field.product.focus();
    await page.keyboard.type("Kablosuz");
    await page.keyboard.press("Tab");
    await expect(field.type).toBeFocused();
    await page.keyboard.type("Stok");
    await page.keyboard.press("Tab");
    await page.keyboard.type("8");
    await page.keyboard.press("Tab");
    await page.keyboard.type("Klavye ile");
    await page.keyboard.press("Enter");
    await expect(notice).toContainText("+8 adet");
    assert.equal(await stock(mouse), before + 8);
    await field.type.focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(field.type).toHaveValue("out");
    await page.keyboard.press("Tab");
    await page.keyboard.type("3");
    await page.keyboard.press("Enter");
    await expect(notice).toContainText("−3 adet");
    assert.equal(await stock(mouse), before + 5);
    await field.type.focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowDown");
    await expect(field.type).toHaveValue("adjustment_out");
    await page.keyboard.press("Tab");
    await page.keyboard.type("1");
    await page.keyboard.press("Enter");
    // The missing reason is reported and receives the focus.
    await expect(field.reason).toBeFocused();
    await page.keyboard.type("Klavye");
    await page.keyboard.press("Enter");
    await expect(notice).toContainText("−1 adet");
    assert.equal(await stock(mouse), before + 4);
  });
  await check("layout at five widths, including longest texts", async () => {
    // Measure the finished page, not the streamed loading state.
    const open = async () => {
      await page.goto(`${url}?urun=${mouse}`);
      await expect(
        page.getByRole("heading", { level: 1, name: "Stok hareketleri" }),
      ).toBeVisible();
      await expect(page.getByText("Sayfa yükleniyor")).toHaveCount(0);
    };
    for (const width of [1440, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await open();
      await fill({ type: "in", quantity: "5", reason: "Tedarikçi teslimatı" });
      await shot(`hareket-${width}`, false);
      await save.click();
      await expect(notice).toContainText("+5 adet");
      await shot(`sonuc-${width}`, false);
      await fill({ type: "out", quantity: "7", reason: "Mağazaya sevk" });
      await shot(`cikis-${width}`, false);
      await save.click();
      await expect(notice).toContainText("−7 adet");
      await shot(`cikis-sonuc-${width}`, false);
    }
    await admin.query(
      "update public.products set name = $1, sku = $2 where id = $3",
      ["Ş".repeat(200), "W".repeat(64), mouse],
    );
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await open();
      await fill({ type: "in", quantity: String(MAX), reason: LONG });
      await save.click();
      await expect(problem(field.quantity)).toBeVisible();
      const fits = () =>
        page.evaluate(() => {
          // The card hides what overflows it, so the table is measured too.
          const table = document.querySelector(".data-table");
          return (
            document.documentElement.scrollWidth <= innerWidth &&
            table.getBoundingClientRect().right <=
              table.parentElement.getBoundingClientRect().right
          );
        });
      assert.ok(await fits(), `${width} refusal`);
      await fill({ quantity: "1" });
      await save.click();
      await expect(notice).toContainText("+1 adet");
      assert.ok(await fits(), `${width} result`);
      await fill({ type: "out", quantity: String(MAX) });
      await expect(preview("Tahmini yeni stok")).toHaveText("Yetersiz stok");
      await save.click();
      await expect(problem(field.quantity)).toContainText("çıkış yapılamaz");
      assert.ok(await fits(), `${width} insufficient`);
      // The longest reason is now in the history as well.
      await expect(historyRows.first()).toContainText(LONG);
    }
  });
  await check("page stays quick with 20,000 stored movements", async () => {
    // Synthetic old rows in one product; written by the Test superuser.
    const id = await addProduct("SM-7000", "Yoğun Ürün");
    await admin.query(
      `insert into public.stock_movements
         (request_id, product_id, created_by, movement_type, quantity, occurred_at, created_at)
       select gen_random_uuid(), $1, $2, 'in', 1, at, at
       from generate_series(1, 20000) i, lateral (select now() - i * interval '1 minute' as at) t`,
      [id, identities[0]],
    );
    await admin.query(
      "update public.products set current_stock = 20000 where id = $1",
      [id],
    );
    await admin.query("analyze public.stock_movements");
    const times = [];
    for (let i = 0; i < 6; i++) {
      const start = performance.now();
      const answer = await fetch(url, { headers: asAdmin });
      assert.match(await answer.text(), /arası/);
      times.push(Math.round(performance.now() - start));
    }
    measurements.historyPageMs = times;
    assert.ok(Math.max(...times.slice(1)) < 1000, times.join(", "));
  });
  await check("every balance equals its movement history", async () => {
    const { rows } = await admin.query(`select p.sku
      from public.products p left join public.stock_movements m on m.product_id = p.id
      group by p.id having p.current_stock <> coalesce(sum(
        case when m.movement_type in ('out', 'adjustment_out') then -m.quantity else m.quantity end), 0)`);
    assert.deepEqual(rows, []);
  });
  await check("no browser exceptions or external requests", async () => {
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
    await admin.query(
      "drop function if exists public.stockmind_test_fail() cascade",
    );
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
    measurements,
    failure: failure ?? null,
    notRun: ["Supabase/remote DB", "screen readers", "browsers besides Edge"],
  };
  await writeFile(
    `${output}/sonuclar.json`,
    `${JSON.stringify(evidence, null, 2)}\n`,
  );
  await Promise.all([admin.end(), app.end()]);
}
