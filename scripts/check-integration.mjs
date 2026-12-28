import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { existsSync, openSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, expect } from "@playwright/test";
import { Pool } from "pg";
import { localConfig, localTarget } from "../src/lib/local/config.ts";
import { adminPool } from "./lib/local-admin.mjs";

// D15, T20: the whole use from sign-in to report as one run, with the
// application and PostgreSQL stopped in the middle, and what earlier suites do
// not combine: outages during a save, a session that ends under an open form,
// and every kind of change at the same time. Separate Test cluster only.
// This suite replaces the server it is given; local-test.ps1 runs it last.
assert.equal(localTarget().name, "test", "Run through scripts/local-test.ps1.");
// Movements of "today" must still be of today at the end.
assert.ok(
  new Date().toLocaleTimeString("tr-TR", { timeZone: "Europe/Istanbul" }) <
    "23:50",
  "Too close to midnight; retry.",
);
const config = localConfig();
const adminSecret = process.env.STOCKMIND_DB_ADMIN_PASSWORD;
const admin = await adminPool();
const app = new Pool({ ...config.database, ...config.app, max: 10 });
// Both are cut off on purpose below.
for (const pool of [admin, app]) {
  pool.on("error", () => {});
  pool.on("connect", (client) => client.on("error", () => {}));
}
const output = "test-results/faz-15/kabul";
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
const connectionLog = resolve(output, "baglantilar.log");
const serverLog = resolve(output, "sunucu.log");
const pageUrl = (path) => `${config.origin}${path}`;
const checks = [];
const measurements = {};
const identities = [];
let browser;
let failure;
let server;
let databaseStopped = false;
let started = false;
let currentCheck = "preflight";

async function check(name, run) {
  currentCheck = name;
  await run();
  checks.push({ name, result: "PASS" });
  console.log(`PASS ${name}`);
}
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
async function until(what, ready, seconds = 30) {
  for (const deadline = Date.now() + seconds * 1000; ; await sleep(50)) {
    if (await ready()) return;
    assert.ok(Date.now() < deadline, what);
  }
}
const one = async (sql, params) => (await admin.query(sql, params)).rows[0];
const count = async (table) =>
  Number((await one(`select count(*) from public.${table}`)).count);

// ---- The documented steps, for the Test environment ----

function script(name, ...args) {
  const result = spawnSync(
    "powershell.exe",
    ["-NoProfile", "-File", `scripts/${name}`, ...args, "-Environment", "Test"],
    {
      // Started postgres would inherit and hold open a stdout pipe.
      stdio: "ignore",
      timeout: 60_000,
      windowsHide: true,
      env: { ...process.env, STOCKMIND_DB_ADMIN_PASSWORD: "" },
    },
  );
  assert.equal(result.status, 0, `${name} ${args.join(" ")} failed.`);
}
const kill = (pid) =>
  spawnSync("taskkill.exe", ["/PID", String(pid), "/T", "/F"], {
    stdio: "ignore",
  });
const listening = () =>
  fetch(pageUrl("/giris")).then(
    (answer) => answer.text().then(() => true),
    () => false,
  );
async function startServer(command) {
  const log = openSync(serverLog, "a");
  server = spawn(
    `npm run ${command} -- --port ${new URL(config.origin).port}`,
    {
      shell: true,
      windowsHide: true,
      stdio: ["ignore", log, log],
      env: {
        ...process.env,
        NODE_OPTIONS: `--import=${pathToFileURL("scripts/lib/record-connections.mjs")}`,
        STOCKMIND_CONNECTION_LOG: connectionLog,
      },
    },
  );
  await until(`npm run ${command} did not start`, listening, 60);
}
async function stopServer(pid = server?.pid) {
  if (pid) kill(pid);
  server = undefined;
  await until("The server did not stop", async () => !(await listening()));
}
function stopDatabase() {
  script("local-db.ps1", "-Action", "Stop");
  databaseStopped = true;
}
/** Like a power cut: PostgreSQL gets no chance to finish anything. */
async function crashDatabase() {
  const file = join(
    process.env.LOCALAPPDATA,
    "StockMind/postgresql-17.12-test/data/postmaster.pid",
  );
  const [pid, , , port] = (await readFile(file, "utf8")).split(/\r?\n/);
  assert.equal(port, "54330", "Only the Test cluster may be cut off.");
  databaseStopped = true;
  kill(pid);
}
function startDatabase() {
  script("local-db.ps1", "-Action", "Start");
  databaseStopped = false;
}
/** Every stored row, the accounts and the sessions, as one value. */
async function fingerprint() {
  const parts = [];
  for (const table of [
    "public.allowed_users",
    "public.categories",
    "public.products",
    "public.stock_movements",
    "auth.users",
    'stockmind_auth."user"',
    "stockmind_auth.session",
    "stockmind_local.migrations",
  ])
    parts.push(
      (
        await one(
          `select coalesce(string_agg(t::text, E'\\n' order by t::text), '') as rows from ${table} t`,
        )
      ).rows,
    );
  return createHash("sha256").update(JSON.stringify(parts)).digest("hex");
}

// ---- Stored movements, added up here and not by the application ----

const sign = (type) => (["out", "adjustment_out"].includes(type) ? -1 : 1);
/** SKU → the stock after each movement; checks every rule on the way. */
async function chains() {
  const { rows } = await admin.query(
    `select p.sku, p.current_stock::integer as stock, m.movement_type as type,
       m.quantity::integer as quantity, m.request_id
     from public.products p
     left join public.stock_movements m on m.product_id = p.id
     order by m.occurred_at, m.id`,
  );
  const result = new Map();
  const stored = new Map();
  for (const { sku, stock, type, quantity } of rows) {
    const chain = result.get(sku) ?? [];
    result.set(sku, chain);
    stored.set(sku, stock);
    if (!type) continue;
    if (type === "opening") assert.equal(chain.length, 0, `${sku}: opening`);
    const after = (chain.at(-1) ?? 0) + sign(type) * quantity;
    assert.ok(after >= 0, `${sku}: below zero`);
    chain.push(after);
  }
  for (const [sku, chain] of result)
    assert.equal(stored.get(sku), chain.at(-1) ?? 0, `${sku}: balance`);
  return result;
}

/** The rows of a report as text; the first line has the column names. */
function parseCsv(text) {
  assert.equal(text[0], "\uFEFF");
  const rows = [[]];
  for (const [, quoted, plain, end] of text
    .slice(1)
    .matchAll(/(?:"((?:[^"]|"")*)"|([^;\r\n]*))(;|\r\n)/g)) {
    rows.at(-1).push(quoted?.replaceAll('""', '"') ?? plain);
    if (end !== ";") rows.push([]);
  }
  rows.pop();
  return rows.slice(1);
}
/** Oldest first: SKU → [stock before, stock after] of each movement. */
function csvChains(rows) {
  const result = new Map();
  for (const row of rows.toReversed()) {
    const [, , sku, , , before, after] = row;
    if (!result.has(sku)) result.set(sku, []);
    result.get(sku).push([Number(before), Number(after)]);
  }
  return result;
}

try {
  await check("empty separate Test database, no Supabase setting", async () => {
    assert.equal(config.database.port, 54330);
    const { count: rows } = await one(`select
      (select count(*) from public.allowed_users) + (select count(*) from public.categories) +
      (select count(*) from public.products) + (select count(*) from public.stock_movements) +
      (select count(*) from stockmind_auth."user") as count`);
    assert.equal(Number(rows), 0);
    started = true;
    assert.deepEqual(
      Object.keys(process.env).filter((key) => /supabase/i.test(key)),
      [],
    );
    for (const file of [
      ".env",
      ".env.local",
      ".env.production",
      ".env.production.local",
    ])
      assert.ok(!existsSync(file), `${file} exists.`);
  });

  await check("both start with the documented commands", async () => {
    await stopServer(process.env.STOCKMIND_TEST_SERVER_PID);
    stopDatabase();
    startDatabase();
    script("local-auth.ps1", "-Action", "Setup");
    await startServer("start");
  });

  const password = randomBytes(30).toString("base64url");
  const email = `admin-${randomUUID().slice(0, 8)}@example.invalid`;
  await check("the account command makes one administrator", async () => {
    // The step behind the hidden prompt of `-Action CreateAdmin`.
    const create = (address) =>
      spawnSync(process.execPath, ["scripts/local-auth.mjs", "CreateAdmin"], {
        encoding: "utf8",
        env: {
          ...process.env,
          STOCKMIND_DB_ADMIN_PASSWORD: adminSecret,
          STOCKMIND_NEW_ADMIN_EMAIL: address,
          STOCKMIND_NEW_ADMIN_PASSWORD: password,
        },
      });
    const first = create(email);
    const second = create(`second-${email}`);
    const { rows } = await admin.query(
      'select id, email from stockmind_auth."user"',
    );
    identities.push(...rows.map((row) => row.id));
    assert.deepEqual([first.status, second.status], [0, 1]);
    assert.deepEqual(
      rows.map((row) => row.email),
      [email],
    );
    assert.equal(await count("allowed_users"), 1);
    for (const { stdout, stderr } of [first, second])
      assert.ok(!`${stdout}${stderr}`.includes(password));
  });

  browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || "msedge",
  });
  const errors = [];
  const external = new Set();
  const newWindow = async () => {
    const context = await browser.newContext({
      locale: "tr-TR",
      timezoneId: "Europe/Istanbul",
      acceptDownloads: true,
    });
    return { context, page: await newTab(context) };
  };
  const newTab = async (context) => {
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on("pageerror", (error) => errors.push(error.name));
    page.on("request", (request) => {
      const target = new URL(request.url());
      if (/^https?:$/.test(target.protocol) && target.origin !== config.origin)
        external.add(target.origin);
    });
    return page;
  };
  const { context, page } = await newWindow();
  const button = (name, at = page) =>
    at.getByRole("button", { name, exact: true });
  const saved = page.locator("#hareket-sonuc");
  const requestId = page.locator('input[name="requestId"]');
  const logIn = async (at = page) => {
    await admin.query('delete from stockmind_auth."rateLimit"');
    await at.goto(pageUrl("/giris"));
    await at.getByLabel("E-posta adresi").fill(email);
    await at.getByLabel("Şifre", { exact: true }).fill(password);
    await button("Giriş yap", at).click();
    await expect(at).toHaveURL(pageUrl("/"));
  };
  const goTo = async (name) => {
    await page
      .getByRole("navigation", { name: "Ana gezinme" })
      .getByRole("link", { name, exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name, exact: true, level: 1 }),
    ).toBeVisible();
  };
  const fillMovement = async (
    { sku, type, quantity, reason = "" },
    at = page,
  ) => {
    const option = at
      .locator("#hareket-urun option")
      .filter({ hasText: `(${sku})` });
    await at
      .locator("#hareket-urun")
      .selectOption(await option.getAttribute("value"));
    await at.locator("#hareket-tur").selectOption({ label: type });
    await at.locator("#hareket-miktar").fill(String(quantity));
    await at.locator("#hareket-aciklama").fill(reason);
  };
  const save = (at = page) => button("Hareketi kaydet", at).click();
  const move = async (sku, type, quantity, stock, reason) => {
    await fillMovement({ sku, type, quantity, reason });
    await save();
    await expect(saved).toContainText(
      `yeni stok ${stock.toLocaleString("tr-TR")} adet`,
    );
  };
  const report = async (path) => {
    await page.goto(pageUrl(path));
    const download = page.waitForEvent("download");
    await page.getByRole("link", { name: "CSV indir" }).click();
    return parseCsv(await readFile(await (await download).path(), "utf8"));
  };
  const shot = (name) =>
    page.screenshot({ path: `${output}/${name}.png`, fullPage: true });

  /**
   * The same figures on every page and in every report. `expected` is written
   * by hand in the checks below; nothing here is calculated from the database.
   */
  async function everywhere({
    stock,
    minimum,
    critical,
    week,
    month,
    analysis,
    chain,
  }) {
    const skus = Object.keys(stock);
    const total = skus.reduce((sum, sku) => sum + stock[sku], 0);
    const cells = (row) =>
      row.locator("td").evaluateAll((all) => all.map((td) => td.textContent));

    await goTo("Ürünler");
    const rows = page.locator(".data-table tbody tr");
    await expect(rows).toHaveCount(skus.length);
    for (const sku of skus) {
      const row = rows.filter({ hasText: sku });
      const [, , current, least, status] = await cells(row);
      assert.deepEqual(
        [current, least, status],
        [
          `${stock[sku]} adet`,
          `${minimum[sku]} adet`,
          critical.includes(sku) ? "Kritik stok" : "Yeterli stok",
        ],
      );
      // The same product on its own page and in the movement form.
      await page.goto(
        pageUrl(
          await row
            .getByRole("link", { name: /ürününü düzenle/ })
            .getAttribute("href"),
        ),
      );
      await expect(page.getByRole("main")).toContainText(
        `Mevcut stok${stock[sku]} adet`,
      );
      await page
        .getByRole("link", { name: "Bu ürüne stok hareketi ekle" })
        .click();
      await expect(page.locator(".summary-list dd").first()).toHaveText(
        `${stock[sku]} adet`,
      );
      await goTo("Ürünler");
    }

    await goTo("Stok hareketleri");
    const steps = Object.fromEntries(skus.map((sku) => [sku, []]));
    const total25 = Object.values(chain).flat().length;
    await expect(rows).toHaveCount(total25);
    for (const text of await rows.allTextContents()) {
      const sku = skus.find((name) => text.includes(name));
      const [, before, after] = /(\d+) → (\d+) adet/.exec(text);
      steps[sku].unshift([Number(before), Number(after)]);
    }
    const expectedSteps = Object.fromEntries(
      skus.map((sku) => [
        sku,
        chain[sku].map((after, i) => [chain[sku][i - 1] ?? 0, after]),
      ]),
    );
    assert.deepEqual(steps, expectedSteps);

    for (const [period, [received, issued]] of [
      ["7", week],
      ["30", month],
    ]) {
      await page.goto(pageUrl(`/?donem=${period}`));
      await expect(page.locator(".summary-value")).toHaveText([
        `${skus.length} ürün`,
        `${total} adet`,
        `${critical.length} ürün`,
      ]);
      await expect(page.locator(".chart-legend strong")).toHaveText([
        `${received} adet`,
        `${issued} adet`,
      ]);
    }

    await goTo("Analiz");
    const groups = page.locator(".analysis-table tbody");
    await expect(groups).toHaveCount(skus.length);
    for (const sku of skus) {
      const [, current, ...figures] = await cells(
        groups.filter({ hasText: sku }).locator("tr").first(),
      );
      assert.deepEqual(
        [current, ...figures],
        [`${stock[sku]} adet`, ...analysis[sku]],
      );
    }

    // The reports: products, movements, analysis.
    assert.deepEqual(
      Object.fromEntries(
        (await report("/urunler")).map((row) => [
          row[1],
          [row[3], row[4], row[5]],
        ]),
      ),
      Object.fromEntries(
        skus.map((sku) => [
          sku,
          [
            String(stock[sku]),
            String(minimum[sku]),
            critical.includes(sku) ? "Kritik stok" : "Yeterli stok",
          ],
        ]),
      ),
    );
    assert.deepEqual(
      Object.fromEntries(csvChains(await report("/hareketler"))),
      expectedSteps,
    );
    for (const row of await report("/analiz")) {
      const [average, days, order] = analysis[row[1]].map(
        // The page writes 3,0 and the report the number 3.
        (text) => /^[\d,]+/.exec(text)?.[0].replace(",0", "") ?? "",
      );
      assert.deepEqual(
        [row[3], row[8], row[9], row[12]],
        [String(stock[row[1]]), average, days, order],
      );
    }
    assert.deepEqual(Object.fromEntries(await chains()), chain);
  }
  const noHistory = ["Yeterli veri yok", "—", "—"];

  // ---- T20 ----

  await check("T20 sign in, category and two products", async () => {
    await page.goto(pageUrl("/urunler"));
    await expect(page).toHaveURL(/\/giris/);
    await logIn();
    await goTo("Ürünler");
    await page.getByRole("link", { name: "Kategorileri yönet" }).click();
    await page.getByLabel("Yeni kategori adı").fill("Bilgisayar Aksesuarları");
    await button("Kategori ekle").click();
    await expect(page.locator("#kategori-sonuc")).toContainText("eklendi");
    for (const [name, sku, minimum, lead, safety] of [
      ["Kablosuz Fare", "FARE-01", 10, 7, 3],
      ["USB-C Kablo", "KABLO-01", 5, 5, 2],
    ]) {
      await goTo("Ürünler");
      await page.getByRole("link", { name: "Yeni ürün ekle" }).click();
      await page.getByLabel("Ürün adı", { exact: true }).fill(name);
      await page.getByLabel("Ürün kodu (SKU)").fill(sku);
      await page
        .getByLabel("Kategori", { exact: true })
        .selectOption({ label: "Bilgisayar Aksesuarları" });
      await page.getByLabel("Minimum stok (adet)").fill(String(minimum));
      await page.getByLabel("Tedarik süresi (gün)").fill(String(lead));
      await page.getByLabel("Güvenlik süresi (gün)").fill(String(safety));
      await button("Kaydet").click();
      await expect(page.locator("#urun-eklendi")).toContainText(sku);
    }
  });

  await check("T20 opening, receipts and issues agree everywhere", async () => {
    await goTo("Stok hareketleri");
    await move("FARE-01", "Açılış stoğu", 100, 100);
    await move("FARE-01", "Stok girişi", 20, 120, "Tedarikçi teslimatı");
    await move("FARE-01", "Stok çıkışı", 45, 75, "Mağazaya sevk");
    await move("KABLO-01", "Stok girişi", 8, 8, "Tedarikçi teslimatı");
    await move("KABLO-01", "Stok çıkışı", 3, 5, "Mağazaya sevk");
    // 75 + 5 = 80 in stock; receipts 20 + 8 = 28; issues 45 + 3 = 48.
    await everywhere({
      stock: { "FARE-01": 75, "KABLO-01": 5 },
      minimum: { "FARE-01": 10, "KABLO-01": 5 },
      critical: ["KABLO-01"],
      week: [28, 48],
      month: [28, 48],
      analysis: { "FARE-01": noHistory, "KABLO-01": noHistory },
      chain: { "FARE-01": [100, 120, 75], "KABLO-01": [8, 5] },
    });
  });

  await check("T20 restart of both keeps everything", async () => {
    // A movement is typed in, but not saved, when both are stopped.
    await goTo("Stok hareketleri");
    await fillMovement({
      sku: "FARE-01",
      type: "Stok çıkışı",
      quantity: 45,
      reason: "Mağazaya sevk",
    });
    const id = await requestId.inputValue();
    const before = await fingerprint();
    const processes = [
      server.pid,
      (await one("select pg_postmaster_start_time() as at")).at.toISOString(),
    ];
    await stopServer();
    stopDatabase();
    const other = await newTab(context);
    await assert.rejects(other.goto(pageUrl("/")));
    await assert.rejects(one("select 1"));

    startDatabase();
    script("local-auth.ps1", "-Action", "Setup");
    await startServer("start");
    const now = (await one("select pg_postmaster_start_time() as at")).at;
    assert.ok(now.toISOString() > processes[1]);
    assert.notEqual(server.pid, processes[0]);
    assert.equal(await fingerprint(), before);

    // The old cookie still opens the pages; nobody signs in again.
    await other.goto(pageUrl("/urunler"));
    await expect(other.locator(".data-table tbody tr")).toHaveCount(2);
    await other.close();
    // And the open form goes on: 75 - 45 = 30, once.
    await save();
    await expect(saved).toContainText("Önceki stok 75 adet, yeni stok 30 adet");
    assert.equal(
      Number(
        (
          await one(
            "select count(*) from public.stock_movements where request_id = $1",
            [id],
          )
        ).count,
      ),
      1,
    );
  });

  await check("T20 refusal, correction and edit agree everywhere", async () => {
    await fillMovement({
      sku: "FARE-01",
      type: "Stok çıkışı",
      quantity: 31,
      reason: "Mağazaya sevk",
    });
    await save();
    await expect(saved).toContainText("Yetersiz stok");
    await fillMovement({
      sku: "FARE-01",
      type: "Düzeltme çıkışı",
      quantity: 2,
    });
    await save();
    await expect(page.locator("#hareket-aciklama")).toHaveAccessibleDescription(
      /gerekçe/i,
    );
    await move("FARE-01", "Düzeltme çıkışı", 2, 28, "Sayım farkı");
    // A changed minimum leaves the stock alone.
    await goTo("Ürünler");
    await page.getByRole("link", { name: /FARE-01/ }).click();
    await page.getByLabel("Minimum stok (adet)").fill("20");
    await button("Değişiklikleri kaydet").click();
    await expect(page.locator("#urun-sonuc")).toContainText("kaydedildi");
    // Stock 28 + 5 = 33; receipts 28; issues 48 + 45 = 93, no correction.
    await everywhere({
      stock: { "FARE-01": 28, "KABLO-01": 5 },
      minimum: { "FARE-01": 20, "KABLO-01": 5 },
      critical: ["KABLO-01"],
      week: [28, 93],
      month: [28, 93],
      analysis: { "FARE-01": noHistory, "KABLO-01": noHistory },
      chain: { "FARE-01": [100, 120, 75, 30, 28], "KABLO-01": [8, 5] },
    });
  });

  await check("T20 suggestion after 30 synthetic days", async () => {
    // Synthetic: only the dates are moved, as if the movements entered above
    // were ten days old and tracking had begun 40 days ago. The trigger that
    // protects the history lets only this Test superuser do so.
    const client = await admin.connect();
    await client.query("begin");
    await client.query("set local session_replication_role = replica");
    await client.query(
      `update public.stock_movements set
         occurred_at = occurred_at - interval '10 days',
         created_at = created_at - interval '10 days'`,
    );
    await client.query(
      "update public.products set tracking_started_at = now() - interval '40 days'",
    );
    await client.query("commit");
    client.release();
    await goTo("Stok hareketleri");
    await move("FARE-01", "Stok çıkışı", 13, 15, "Mağazaya sevk");
    // FARE-01: 45 + 45 = 90 issued in 30 days, today's 13 not counted: 3 a day;
    // 15 ÷ 3 = 5 days; 3 × (7 + 3) - 15 = 15 items.
    // KABLO-01: 3 ÷ 30 = 0.1; 5 ÷ 0.1 = 50 days; 0.1 × 7 = 0.7 < 5: none.
    await everywhere({
      stock: { "FARE-01": 15, "KABLO-01": 5 },
      minimum: { "FARE-01": 20, "KABLO-01": 5 },
      critical: ["FARE-01", "KABLO-01"],
      week: [0, 13],
      month: [28, 106],
      analysis: {
        "FARE-01": ["3,0 adet/gün", "5 gün", "15 adet"],
        "KABLO-01": ["0,1 adet/gün", "50 gün", "0 adet"],
      },
      chain: { "FARE-01": [100, 120, 75, 30, 28, 15], "KABLO-01": [8, 5] },
    });
    for (const [name, path] of [
      ["panel", "/?donem=30"],
      ["analiz", "/analiz"],
      ["hareketler", "/hareketler"],
    ]) {
      await page.goto(pageUrl(path));
      await page.waitForLoadState("networkidle");
      await shot(name);
    }
  });

  await check("T20 filtered report, sign out and back in", async () => {
    // The filter is chosen on the page; the report follows it.
    await page.goto(pageUrl("/hareketler"));
    await page.getByLabel("Türe göre").selectOption({ label: "Stok çıkışı" });
    await button("Filtrele").click();
    await expect(page.locator(".data-table tbody tr")).toHaveCount(4);
    const download = page.waitForEvent("download");
    await page.getByRole("link", { name: "CSV indir" }).click();
    const file = await download;
    await file.saveAs(`${output}/stok-cikislari.csv`);
    const rows = parseCsv(await readFile(await file.path(), "utf8"));
    assert.deepEqual(
      rows.map((row) => [row[2], row[4], row[6]]),
      [
        ["FARE-01", "-13", "15"],
        ["FARE-01", "-45", "30"],
        ["KABLO-01", "-3", "5"],
        ["FARE-01", "-45", "75"],
      ],
    );
    const cookie = (await context.cookies())
      .map(({ name, value }) => `${name}=${value}`)
      .join("; ");
    await button("Çıkış yap").click();
    await expect(page.locator("#auth-message")).toHaveText(
      "Oturumunuz kapatıldı.",
    );
    for (const [path, status] of [
      ["/api/rapor/hareketler", 401],
      ["/api/erisim", 401],
      // The page itself is a 200 that only leads to the sign-in page.
      ["/hareketler", 200],
    ]) {
      const answer = await fetch(pageUrl(path), {
        headers: { cookie },
        redirect: "manual",
      });
      const text = await answer.text();
      assert.ok(!text.includes("FARE-01"));
      assert.equal(text.includes("/giris?durum=oturum"), status === 200);
      assert.equal(answer.status, status, path);
    }
    await logIn();
    await goTo("Ürünler");
    await expect(
      page.locator(".data-table tbody tr").filter({ hasText: "FARE-01" }),
    ).toContainText("15 adet");
  });

  // ---- Outages while something is being saved ----

  const state = async () => [
    await count("categories"),
    await count("products"),
    await count("stock_movements"),
  ];

  await check("PostgreSQL is cut off in the middle of a save", async () => {
    const before = await state();
    await page.goto(pageUrl("/hareketler"));
    await fillMovement({
      sku: "FARE-01",
      type: "Stok girişi",
      quantity: 6,
      reason: "Tedarikçi teslimatı",
    });
    const id = await requestId.inputValue();
    const lock = await admin.connect();
    await lock.query("begin");
    await lock.query(
      "select 1 from public.products where sku = 'FARE-01' for update",
    );
    await save();
    await until(
      "The save did not reach the database",
      async () =>
        (await one("select count(*) from pg_locks where not granted")).count >
        0,
    );
    await crashDatabase();
    lock.release(true);
    await expect(saved).toContainText("sonucu doğrulanamadı");
    assert.equal(await requestId.inputValue(), id);

    startDatabase();
    assert.deepEqual(await state(), before);
    await chains();
    // The same form, sent again, saves it once: 15 + 6 = 21.
    await save();
    await expect(saved).toContainText("yeni stok 21 adet");
    assert.deepEqual(await state(), [before[0], before[1], before[2] + 1]);
  });

  await check("a retry during an outage never counts twice", async () => {
    const before = await state();
    const [category, product] = [await newTab(context), await newTab(context)];
    await category.goto(pageUrl("/urunler/kategoriler"));
    await category.getByLabel("Yeni kategori adı").fill("Kesintide Yazılan");
    await product.goto(pageUrl("/urunler/yeni"));
    await product.locator("#urun-ad").fill("Kesintide Yazılan Ürün");
    await product.locator("#urun-sku").fill("KESINTI-1");
    await product.locator("#urun-kategori").selectOption({ index: 1 });
    for (const field of ["minimumStock", "leadTimeDays", "safetyDays"])
      await product.locator(`#urun-${field}`).fill("4");

    // Saved, but the answer is lost, and then the database is gone.
    await page.goto(pageUrl("/hareketler"));
    await fillMovement({
      sku: "FARE-01",
      type: "Stok çıkışı",
      quantity: 6,
      reason: "Mağazaya sevk",
    });
    const id = await requestId.inputValue();
    await page.route("**/hareketler*", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      await route.fetch();
      await route.abort("connectionreset");
    });
    await save();
    await expect(saved).toContainText("sonucu doğrulanamadı");
    await page.unroute("**/hareketler*");
    stopDatabase();

    // The page says "save again". Doing so now must not lose the form: a
    // movement entered anew would get a new id and count a second time.
    const answered = page.waitForResponse(
      (answer) => answer.request().method() === "POST",
    );
    await save();
    await (await answered).finished();
    await expect(button("Hareketi kaydet")).toBeEnabled();
    await expect(page).toHaveURL(pageUrl("/hareketler"));
    await expect(saved).toContainText("sonucu doğrulanamadı");
    assert.equal(await requestId.inputValue(), id);
    await expect(page.locator("#hareket-miktar")).toHaveValue("6");
    await button("Kategori ekle", category).click();
    await expect(category.locator("#kategori-sonuc")).toContainText(
      "doğrulanamadı",
    );
    await expect(category.getByLabel("Yeni kategori adı")).toHaveValue(
      "Kesintide Yazılan",
    );
    await button("Kaydet", product).click();
    await expect(product.locator("#urun-sonuc")).toContainText("doğrulanamadı");
    await expect(product.locator("#urun-sku")).toHaveValue("KESINTI-1");
    // Nothing is shown without the database.
    assert.equal(
      (await context.request.get(pageUrl("/api/rapor/urunler"))).status(),
      503,
    );

    startDatabase();
    await save();
    await expect(saved).toContainText("ikinci kez eklenmedi");
    await expect(saved).toContainText("güncel stoğu 15 adet");
    await button("Kategori ekle", category).click();
    await expect(category.locator("#kategori-sonuc")).toContainText("eklendi");
    await button("Kaydet", product).click();
    await expect(product.locator("#urun-eklendi")).toContainText("KESINTI-1");
    assert.deepEqual(
      await state(),
      before.map((value) => value + 1),
    );
    await chains();
    await category.close();
    await product.close();
  });

  // ---- The session ends while forms are open ----

  await check("a session that ends saves nothing more", async () => {
    const before = await state();
    const open = async (path) => {
      const tab = await newTab(context);
      await tab.goto(pageUrl(path));
      return tab;
    };
    const movement = await open("/hareketler");
    await fillMovement(
      { sku: "FARE-01", type: "Stok çıkışı", quantity: 1 },
      movement,
    );
    const category = await open("/urunler/kategoriler");
    await category.getByLabel("Yeni kategori adı").fill("Oturumsuz");
    await page.goto(pageUrl("/urunler"));
    const href = await page
      .getByRole("link", { name: /FARE-01/ })
      .getAttribute("href");
    const edit = await open(href);
    await edit.getByLabel("Minimum stok (adet)").fill("99");
    const archive = await open(href);
    const list = await open("/urunler");

    await admin.query(
      `update stockmind_auth.session set "expiresAt" = now() - interval '1 second'`,
    );
    for (const [tab, name] of [
      [movement, "Hareketi kaydet"],
      [category, "Kategori ekle"],
      [edit, "Değişiklikleri kaydet"],
      [archive, "Arşivle"],
    ]) {
      await button(name, tab).click();
      await expect(tab, name).toHaveURL(/\/giris\?durum=oturum/);
      await expect(tab.locator("#auth-message")).toContainText("süresi doldu");
      await tab.close();
    }
    await list.getByRole("link", { name: "CSV indir" }).click();
    await expect(list.locator(".report-result")).toContainText(
      "Oturumunuz kapalı",
    );
    await list.close();
    assert.deepEqual(await state(), before);
    const row = await one(
      `select current_stock::integer as stock, minimum_stock::integer as minimum,
         archived_at from public.products where sku = 'FARE-01'`,
    );
    assert.deepEqual(row, { stock: 15, minimum: 20, archived_at: null });
  });

  await check("the revoke command signs every window out", async () => {
    await logIn();
    const second = await newWindow();
    await logIn(second.page);
    // Signing out in one window leaves the other alone.
    await button("Çıkış yap", second.page).click();
    await expect(second.page).toHaveURL(/durum=cikis/);
    await page.goto(pageUrl("/urunler"));
    await expect(page).toHaveURL(pageUrl("/urunler"));
    await logIn(second.page);
    script("local-auth.ps1", "-Action", "RevokeSessions");
    for (const window of [page, second.page]) {
      await window.goto(pageUrl("/urunler"));
      await expect(window).toHaveURL(/\/giris\?durum=oturum/);
    }
    await second.context.close();
    await logIn();
  });

  // ---- Everything at the same time ----

  await check("400 mixed changes at once keep every balance", async () => {
    const token = (
      await one("select token from stockmind_auth.session limit 1")
    ).token;
    const skus = ["KARMA-1", "KARMA-2", "KARMA-3", "KARMA-4"];
    const ids = [];
    for (const sku of skus)
      ids.push(
        (
          await one(
            `insert into public.products (category_id, sku, name)
             select id, $1, $1 from public.categories limit 1 returning id`,
            [sku],
          )
        ).id,
      );
    const asApp = async (sql, params) => {
      const client = await app.connect();
      try {
        await client.query("begin");
        await client.query(
          "select set_config('stockmind.session_token', $1, true)",
          [token],
        );
        const { rows } = await client.query(sql, params);
        await client.query("commit");
        return { row: rows[0] };
      } catch (error) {
        await client.query("rollback");
        return { refused: error.constraint ?? error.code };
      } finally {
        client.release();
      }
    };
    const record = (request) =>
      asApp("select * from public.record_stock_movement($1,$2,$3,$4,$5)", [
        request.id,
        request.product,
        request.type,
        request.quantity,
        request.reason,
      ]);

    // The browser's own request, for the same rush through the application.
    await page.goto(pageUrl("/hareketler"));
    await fillMovement({ sku: "KARMA-1", type: "Stok girişi", quantity: 50 });
    const waiting = page.waitForRequest((sent) => sent.method() === "POST");
    const firstId = await requestId.inputValue();
    await save();
    const posted = await waiting;
    await expect(saved).toContainText("yeni stok 50 adet");
    const headers = Object.fromEntries(
      Object.entries(await posted.allHeaders()).filter(
        ([key]) => !key.startsWith(":") && key !== "content-length",
      ),
    );
    const body = posted.postDataBuffer().toString("utf8");
    const field = (text, name, value) => {
      const pattern = new RegExp(`(name="[_\\d]*${name}"\r\n\r\n)[^\r]*`);
      assert.match(text, pattern);
      return text.replace(pattern, (_, start) => start + value);
    };
    const throughPage = async (request) => {
      let text = body.replaceAll(firstId, request.id);
      text = field(text, "productId", request.product);
      text = field(text, "type", request.type);
      text = field(text, "quantity", String(request.quantity));
      text = field(text, "reason", request.reason ?? "");
      const answer = await fetch(posted.url(), {
        method: "POST",
        headers,
        body: Buffer.from(text, "utf8"),
      });
      const said = await answer.text();
      if (/ kaydedildi: /.test(said)) return { row: { replayed: false } };
      if (/ikinci kez eklenmedi/.test(said)) return { row: { replayed: true } };
      const [refused] = Object.entries({
        stock_movements_product_active: /Bu ürün arşivlenmiş/,
        stock_movements_stock_sufficient: /Yetersiz stok/,
        stock_movements_opening_first: /yalnız ilk hareket olabilir/,
        stock_movements_request_key: /farklı bilgilerle zaten kaydedilmiş/,
      }).find(([, message]) => message.test(said)) ?? ["unknown answer"];
      return { refused };
    };

    // The same order of requests every time (a small linear generator).
    let seed = 15;
    const random = (limit) => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return Math.floor((seed / 2 ** 31) * limit);
    };
    const types = ["in", "out", "out", "adjustment_in", "adjustment_out"];
    const requests = [];
    const tasks = Array.from({ length: 400 }, (_, i) => {
      const kind = random(20);
      const product = ids[random(ids.length)];
      if (kind < 3)
        return () =>
          asApp(
            `update public.products set archived_at = ${kind === 0 ? "now()" : "null"}
             where id = $1`,
            [product],
          );
      if (kind === 3)
        return () =>
          asApp("update public.products set minimum_stock = $2 where id = $1", [
            product,
            random(30),
          ]);
      let request;
      if (kind < 7 && requests.length > 20)
        // An earlier request again; some of them with another quantity.
        request = { ...requests[requests.length - 1 - random(20)] };
      else {
        const type = random(12) === 0 ? "opening" : types[random(types.length)];
        request = {
          id: randomUUID(),
          product,
          type,
          quantity: 1 + random(40),
          reason: type.startsWith("adjustment") ? "Sayım farkı" : null,
        };
      }
      if (kind === 6) request.quantity += 1;
      requests.push(request);
      const send = i % 3 === 0 ? throughPage : record;
      return async () => {
        request.result = await send(request);
      };
    });
    // Reports are read during the rush; each must fit together in itself.
    let running = true;
    let reports = 0;
    const cookie = headers.cookie;
    const reading = (async () => {
      while (running) {
        const answer = await fetch(pageUrl("/api/rapor/hareketler"), {
          headers: { cookie },
        });
        assert.equal(answer.status, 200);
        // `text()` would drop the byte order mark.
        const file = Buffer.from(await answer.arrayBuffer()).toString("utf8");
        for (const [sku, steps] of csvChains(parseCsv(file)))
          for (const [i, [before]] of steps.entries())
            assert.equal(before, steps[i - 1]?.[1] ?? 0, `report: ${sku}`);
        reports++;
      }
    })();
    reading.catch(() => {});
    const queue = [...tasks];
    await Promise.all(
      Array.from({ length: 16 }, async () => {
        for (let task = queue.shift(); task; task = queue.shift()) await task();
      }),
    );
    running = false;
    await reading;

    // Every accepted request is stored exactly once, as it was sent.
    const { rows } = await admin.query(
      `select request_id, product_id, movement_type, quantity::integer as quantity
       from public.stock_movements where product_id = any($1)`,
      [ids],
    );
    const stored = new Map(rows.map((row) => [row.request_id, row]));
    assert.equal(stored.size, rows.length);
    const accepted = requests.filter((item) => item.result.row);
    const refused = Object.groupBy(
      requests.filter((item) => item.result.refused),
      (item) => item.result.refused,
    );
    for (const request of accepted)
      assert.deepEqual(stored.get(request.id), {
        request_id: request.id,
        product_id: request.product,
        movement_type: request.type,
        quantity: request.quantity,
      });
    // One more: the movement saved on the page before the rush.
    assert.equal(
      new Set(accepted.map((item) => item.id)).size + 1,
      stored.size,
    );
    assert.equal(
      accepted.filter((item) => !item.result.row.replayed).length + 1,
      stored.size,
    );
    // Only the known refusals: no deadlock, time limit or unknown answer.
    assert.deepEqual(
      Object.keys(refused).filter(
        (reason) =>
          ![
            "stock_movements_opening_first",
            "stock_movements_product_active",
            "stock_movements_request_key",
            "stock_movements_stock_sufficient",
          ].includes(reason),
      ),
      [],
    );
    const chain = await chains();
    measurements.mixedChanges = {
      tasks: tasks.length,
      simultaneous: 16,
      stored: stored.size,
      repeatedWithoutEffect: accepted.filter((item) => item.result.row.replayed)
        .length,
      refused: Object.fromEntries(
        Object.entries(refused).map(([key, list]) => [key, list.length]),
      ),
      reportsReadMeanwhile: reports,
      balances: Object.fromEntries(
        skus.map((sku) => [sku, chain.get(sku).at(-1)]),
      ),
    };
    assert.ok(reports > 0);
  });

  await check("every page agrees with the stored movements", async () => {
    await admin.query("update public.products set archived_at = null");
    const chain = await chains();
    const byCsv = csvChains(await report("/hareketler"));
    for (const [sku, stocks] of chain)
      assert.deepEqual(byCsv.get(sku)?.map(([, after]) => after) ?? [], stocks);
    const last = (sku) => chain.get(sku).at(-1) ?? 0;
    assert.deepEqual(
      Object.fromEntries(
        (await report("/urunler")).map((row) => [row[1], Number(row[3])]),
      ),
      Object.fromEntries([...chain.keys()].map((sku) => [sku, last(sku)])),
    );
    assert.deepEqual(
      Object.fromEntries(
        (await report("/analiz")).map((row) => [row[1], Number(row[3])]),
      ),
      Object.fromEntries([...chain.keys()].map((sku) => [sku, last(sku)])),
    );
    await page.goto(pageUrl("/"));
    await expect(page.locator(".summary-value").nth(1)).toHaveText(
      `${[...chain.keys()]
        .reduce((sum, sku) => sum + last(sku), 0)
        .toLocaleString("tr-TR")} adet`,
    );
  });

  // ---- The development server, as README tells to start it ----

  await check("npm run dev shows and saves the same", async () => {
    await stopServer();
    await startServer("dev");
    page.setDefaultTimeout(30_000);
    const patient = expect.configure({ timeout: 30_000 });
    for (const [path, heading] of [
      ["/", "Kontrol paneli"],
      ["/urunler", "Ürünler"],
      ["/analiz", "Analiz"],
      ["/hareketler", "Stok hareketleri"],
    ]) {
      await page.goto(pageUrl(path));
      await patient(
        page.getByRole("heading", { name: heading, exact: true, level: 1 }),
      ).toBeVisible();
    }
    await page.waitForLoadState("networkidle");
    await fillMovement({ sku: "FARE-01", type: "Stok girişi", quantity: 5 });
    await save();
    await patient(saved).toContainText("yeni stok 20 adet");
    await chains();
  });

  await check("no external connection, no unhandled error", async () => {
    await stopServer();
    assert.deepEqual(errors, []);
    assert.deepEqual([...external], []);
    const targets = [
      ...new Set((await readFile(connectionLog, "utf8")).trim().split("\n")),
    ].sort();
    measurements.serverConnections = targets;
    // The record itself works: the database is in it.
    assert.ok(targets.some((line) => line.endsWith(" 127.0.0.1:54330")));
    assert.deepEqual(
      targets.filter(
        (line) => !/ (127\.0\.0\.1|localhost|::1):\d+$|pipe/.test(line),
      ),
      [],
    );
    const log = await readFile(serverLog, "utf8");
    assert.ok(!/uncaughtException|unhandledRejection/i.test(log), "server log");
  });
} catch (error) {
  failure = { check: currentCheck, error: error.code ?? error.name };
  // Assertion text can include tokens; only local synthetic UI text is shown.
  console.error(`FAIL ${currentCheck}: ${failure.error}`);
  if (process.env.STOCKMIND_TEST_DEBUG) console.error(error.stack);
  process.exitCode = 1;
} finally {
  const version = browser?.version();
  await browser?.close();
  if (server) kill(server.pid);
  if (databaseStopped) startDatabase();
  if (started) {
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
    browser: version,
    database: `PostgreSQL 17.12 / loopback:${config.database.port}`,
    checks,
    measurements,
    failure: failure ?? null,
    synthetic: [
      "All names and figures.",
      "The 30 days of history: dates of movements entered on the page were moved by the Test superuser.",
    ],
    notRun: [
      "the hidden password prompt itself",
      "connections of the native compiler behind npm run dev and build (fonts)",
      "restart of the computer",
      "Supabase/remote DB",
      "browsers besides Edge",
    ],
  };
  await writeFile(
    `${output}/sonuclar.json`,
    `${JSON.stringify(evidence, null, 2)}\n`,
  );
  await Promise.all([admin.end(), app.end()]);
}
