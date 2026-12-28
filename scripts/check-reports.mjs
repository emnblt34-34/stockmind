import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { localConfig, localTarget } from "../src/lib/local/config.ts";
import { adminPool, createIdentity, provisioner } from "./lib/local-admin.mjs";

// D13, T13: CSV reports against real Next.js/PostgreSQL in the separate Test
// cluster. Files are read back by the parser below, and expected rows are
// worked out here from plain table dumps; neither uses the application's own
// modules. Credentials and cookies never enter evidence.
assert.equal(localTarget().name, "test", "Run through scripts/local-test.ps1.");
const config = localConfig();
const admin = await adminPool();
const output = "test-results/faz-13";
await mkdir(output, { recursive: true });
const pageUrl = (name) => `${config.origin}/${name}`;
const reportUrl = (name) => `${config.origin}/api/rapor/${name}`;
const LIMIT = 50_000;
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
const address = (url, params = {}) => `${url}?${new URLSearchParams(params)}`;

// The analysis counts back from today, so today must not end during the run.
const [today, clock] = new Date(Date.now() + 3 * 3600_000)
  .toISOString()
  .split("T");
assert.ok(clock > "00:05" && clock < "23:30", "Too close to midnight; retry.");
/** The day `back` days before today, as YYYY-MM-DD. */
const dayAt = (back) =>
  new Date(Date.parse(`${today}T00:00:00Z`) - back * 86400_000)
    .toISOString()
    .slice(0, 10);
const at = (back, time = "12:00") => `${dayAt(back)}T${time}+03:00`;
/** Türkiye time as "YYYY-MM-DD HH:MM:SS"; it is UTC+3 for all fixtures. */
const localTime = (date) =>
  new Date(date.getTime() + 3 * 3600_000)
    .toISOString()
    .slice(0, 19)
    .replace("T", " ");

/**
 * A strict reader for exactly the promised format: byte order mark, UTF-8,
 * semicolons, CRLF, quoted text and bare numbers. Numbers become JavaScript
 * numbers and an empty bare cell becomes null, so a quoted "7" is not a 7.
 */
function readCsv(bytes) {
  assert.deepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf], "BOM");
  const text = new TextDecoder("utf-8", {
    fatal: true,
    ignoreBOM: true,
  }).decode(bytes.subarray(3));
  const rows = [];
  let row = [];
  let i = 0;
  while (i < text.length) {
    let cell;
    if (text[i] === '"') {
      cell = "";
      i++;
      for (;;) {
        assert.ok(i < text.length, "unclosed quote");
        if (text[i] !== '"') cell += text[i++];
        else if (text[i + 1] === '"') {
          cell += '"';
          i += 2;
        } else break;
      }
      i++;
    } else {
      let bare = "";
      while (i < text.length && !';\r\n"'.includes(text[i])) bare += text[i++];
      assert.match(bare, /^(-?\d+(,\d{1,2})?)?$/, `bare cell ${bare}`);
      cell = bare ? Number(bare.replace(",", ".")) : null;
    }
    row.push(cell);
    if (text[i] === ";") i++;
    else {
      assert.equal(text.slice(i, i + 2), "\r\n", "end of a row");
      i += 2;
      rows.push(row);
      row = [];
    }
  }
  assert.equal(row.length, 0, "last row ends");
  for (const { length } of rows) assert.equal(length, rows[0].length);
  return { header: rows[0], rows: rows.slice(1) };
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
async function addMovement(product, type, quantity, time, reason = null) {
  await admin.query(
    `insert into public.stock_movements (request_id, product_id, created_by,
       movement_type, quantity, reason, occurred_at, created_at)
     values (gen_random_uuid(), $1, $2, $3, $4, $5, $6, now())`,
    [product, identities[0], type, quantity, reason, time],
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
const setActive = (value) =>
  admin.query(
    "update public.allowed_users set is_active = $2 where user_id = $1",
    [identities[0], value],
  );

const collator = new Intl.Collator("tr-TR");
// PostgreSQL orders names that only differ invisibly by their bytes.
const byName = (a, b) =>
  collator.compare(a.name, b.name) ||
  Buffer.compare(Buffer.from(a.name), Buffer.from(b.name)) ||
  (a.id < b.id ? -1 : 1);
async function productDump() {
  const { rows } = await admin.query(
    `select p.id, p.sku, p.name, c.name as category, p.category_id,
       p.current_stock::integer as stock, p.minimum_stock::integer as minimum,
       p.lead_time_days::integer as lead, p.safety_days::integer as safety,
       p.archived_at is not null as archived,
       to_char(p.tracking_started_at at time zone 'UTC',
         'YYYY-MM-DD HH24:MI:SS.US') as tracking
     from public.products p join public.categories c on c.id = p.category_id`,
  );
  return rows;
}
const PRODUCT_HEADER = [
  "Ürün adı",
  "Ürün kodu (SKU)",
  "Kategori",
  "Mevcut stok (adet)",
  "Minimum stok (adet)",
  "Stok durumu",
];
/** `harmless` is the text a spreadsheet may see; it is written by hand. */
async function expectedProducts(matches, harmless = (text) => text) {
  return (await productDump())
    .filter(matches)
    .sort((a, b) => a.archived - b.archived || byName(a, b))
    .map((p) => [
      harmless(p.name),
      p.sku,
      harmless(p.category),
      p.stock,
      p.minimum,
      p.archived
        ? "Arşivlendi"
        : p.stock <= p.minimum
          ? "Kritik stok"
          : "Yeterli stok",
    ]);
}
const MOVEMENT_HEADER = [
  "Tarih ve saat (Türkiye)",
  "Ürün adı",
  "Ürün kodu (SKU)",
  "Hareket türü",
  "Stok değişimi (adet)",
  "Önceki stok (adet)",
  "Yeni stok (adet)",
  "Açıklama",
  "İşlemi yapan",
];
const typeNames = {
  in: "Stok girişi",
  out: "Stok çıkışı",
  adjustment_in: "Düzeltme girişi",
  adjustment_out: "Düzeltme çıkışı",
  opening: "Açılış stoğu",
};
/** Newest first, with every stock added up from the first movement on. */
async function expectedMovements(matches, email, harmless = (text) => text) {
  const { rows } = await admin.query(
    `select m.id, m.product_id, p.name, p.sku, m.movement_type as type,
       m.quantity::integer as quantity, m.reason, m.occurred_at
     from public.stock_movements m join public.products p on p.id = m.product_id
     order by m.occurred_at, m.id`,
  );
  const stock = new Map();
  for (const row of rows) {
    const before = stock.get(row.product_id) ?? 0;
    const after = before + sign(row.type) * row.quantity;
    stock.set(row.product_id, after);
    row.day = localTime(row.occurred_at).slice(0, 10);
    row.cells = [
      localTime(row.occurred_at),
      harmless(row.name),
      row.sku,
      typeNames[row.type],
      after - before,
      before,
      after,
      row.reason === null ? null : harmless(row.reason),
      email,
    ];
  }
  return rows
    .reverse()
    .filter(matches)
    .map(({ cells }) => cells);
}
const ANALYSIS_HEADER = [
  "Ürün adı",
  "Ürün kodu (SKU)",
  "Stok durumu",
  "Mevcut stok (adet)",
  "Minimum stok (adet)",
  "Dönemin ilk günü",
  "Dönemin son günü",
  "Dönemdeki stok çıkışı (adet)",
  "Günlük ortalama (adet)",
  "Yaklaşık yeterlilik (gün, aşağı yuvarlanmış)",
  "Tedarik süresi (gün)",
  "Güvenlik günü",
  "Önerilen sipariş (adet)",
  "Analiz sonucu",
  "Gerekçe",
];
/** Every column but the last, with whole numbers only. */
async function expectedAnalysis() {
  const { rows: movements } = await admin.query(
    `select product_id, quantity::integer as quantity, occurred_at
     from public.stock_movements where movement_type = 'out'`,
  );
  const issued = new Map();
  for (const { product_id, quantity, occurred_at } of movements) {
    const day = localTime(occurred_at).slice(0, 10);
    if (day >= dayAt(30) && day <= dayAt(1))
      issued.set(product_id, (issued.get(product_id) ?? 0) + quantity);
  }
  return (await productDump())
    .filter((p) => !p.archived)
    .map((p) => {
      const out = issued.get(p.id) ?? 0;
      const critical = p.stock <= p.minimum;
      const complete = p.tracking <= `${dayAt(31)} 21:00:00.000000`;
      const known = complete && out > 0;
      const days = known ? Math.floor((p.stock * 30) / out) : null;
      const missing = out * (p.lead + p.safety) - p.stock * 30;
      const order = known
        ? missing > 0
          ? Math.floor((missing + 29) / 30)
          : 0
        : null;
      const result = !complete
        ? "veri-yok"
        : !known
          ? "cikis-yok"
          : order > 0
            ? "siparis"
            : "yeterli";
      return {
        ...p,
        critical,
        result,
        rank: p.stock === 0 ? 0 : critical ? 1 : order > 0 ? 2 : 3,
        days: days ?? Number.MAX_VALUE,
        cells: [
          p.name,
          p.sku,
          p.stock === 0
            ? "Stok bitti"
            : critical
              ? "Kritik stok"
              : order > 0
                ? "Sipariş önerilir"
                : known && p.lead + p.safety > 0
                  ? "Yeterli stok"
                  : "Minimumun üstünde",
          p.stock,
          p.minimum,
          dayAt(30),
          dayAt(1),
          complete ? out : null,
          // out / 30 in hundredths, rounded: out × 10 / 3
          known ? Math.floor((out * 20 + 3) / 6) / 100 : null,
          days,
          p.lead,
          p.safety,
          order,
          {
            siparis: "Sipariş önerilen",
            yeterli: "Sipariş önerilmeyen",
            "cikis-yok": "Bu dönemde çıkış yok",
            "veri-yok": "Yeterli veri yok",
          }[result],
        ],
      };
    })
    .sort((a, b) => a.rank - b.rank || a.days - b.days || byName(a, b));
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
  const signIn = async (address) => {
    await admin.query('delete from stockmind_auth."rateLimit"');
    const response = await provision.api.signInEmail({
      body: { email: address, password },
      asResponse: true,
    });
    return response.headers.getSetCookie()[0].split(";")[0];
  };
  const outsiderCookie = await signIn(outsiderEmail);
  const adminCookie = await signIn(email);

  browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || "msedge",
  });
  // A computer far from Türkiye: times in the file must not follow its clock.
  const context = await browser.newContext({
    locale: "tr-TR",
    timezoneId: "America/New_York",
    acceptDownloads: true,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  const external = new Set();
  const requested = [];
  const downloads = [];
  page.on("pageerror", () => errors.push("pageerror"));
  page.on("download", (download) => downloads.push(download));
  page.on("request", (request) => {
    const target = new URL(request.url());
    if (/^https?:$/.test(target.protocol) && target.origin !== config.origin)
      external.add(target.origin);
    if (target.pathname.startsWith("/api/rapor/")) requested.push(target.href);
  });
  const logIn = async () => {
    await admin.query('delete from stockmind_auth."rateLimit"');
    await page.goto(pageUrl("giris"));
    await page.getByLabel("E-posta adresi").fill(email);
    await page.getByLabel("Şifre", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Giriş yap", exact: true }).click();
    await expect(page).toHaveURL(`${config.origin}/`);
  };
  await logIn();

  const link = page.locator(".report-download a.button");
  const result = page.locator(".report-result");
  const next = page.getByRole("link", { name: "Sonraki" });
  const position = page.locator(".pagination p");
  const settled = page.locator(".list-summary, .empty-state, .notice-error");
  const open = async (name, params) => {
    await page.goto(address(pageUrl(name), params));
    await expect(settled.first()).toBeVisible();
    await expect(page.getByText("Liste yükleniyor…")).toHaveCount(0);
  };
  const get = (name, params, cookie = adminCookie, options = {}) =>
    fetch(address(reportUrl(name), params), {
      headers: { cookie },
      redirect: "manual",
      ...options,
    });
  async function report(name, params) {
    const response = await get(name, params);
    assert.equal(response.status, 200, `${name} ${JSON.stringify(params)}`);
    const file = readCsv(new Uint8Array(await response.arrayBuffer()));
    assert.equal(Number(response.headers.get("x-row-count")), file.rows.length);
    return file;
  }
  async function refused(name, params, status, text, cookie) {
    const response = await get(name, params, cookie);
    assert.equal(response.status, status, `${name} ${JSON.stringify(params)}`);
    assert.match(response.headers.get("content-type"), /^text\/plain/);
    assert.equal(response.headers.get("content-disposition"), null);
    assert.match(response.headers.get("cache-control"), /no-store/);
    const body = await response.text();
    assert.match(body, text);
    return body;
  }
  /** Clicks the link of the open page and reads the file that was saved. */
  async function save(rows) {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      link.click(),
    ]);
    assert.match(
      download.suggestedFilename(),
      /^stockmind-(urunler|hareketler|analiz)-\d{4}-\d\d-\d\d-\d\d-\d\d\.csv$/,
    );
    await expect(result).toContainText(
      `Rapor hazır: ${rows.toLocaleString("tr-TR")} satır, ${download.suggestedFilename()}`,
    );
    return {
      name: download.suggestedFilename(),
      bytes: new Uint8Array(await readFile(await download.path())),
    };
  }
  /** One column of every page of the open list, following "Sonraki". */
  async function walk(selector) {
    const all = [];
    for (;;) {
      const text = await position.textContent();
      all.push(...(await page.locator(selector).allTextContents()));
      const [, number, pages] = /Sayfa (\d+) \/ (\d+)/.exec(text);
      if (number === pages) return all;
      await next.click();
      await expect(position).toContainText(`Sayfa ${Number(number) + 1} /`);
    }
  }
  async function shot(name) {
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `${output}/${name}.png`, fullPage: true });
  }

  const devices = await addCategory("Çevre Birimleri");
  const cables = await addCategory("Kablo ve Bağlantı");

  await check("nothing to report: no link and no file", async () => {
    for (const name of ["urunler", "analiz"]) {
      await open(name);
      await expect(link).toHaveCount(0);
      await refused(name, {}, 404, /kayıt yok, dosya oluşturulmadı/);
    }
    await refused("hareketler", {}, 404, /kayıt yok, dosya oluşturulmadı/);
  });

  // Written by hand: what is stored, and what a spreadsheet may get.
  const names = {
    "=1+1": "'=1+1",
    "+1+1": "'+1+1",
    "-1+1": "'-1+1",
    "- 1+1": "'- 1+1",
    "@SUM(1;1)": "'@SUM(1;1)",
    '=HYPERLINK("http://example.invalid";"Fiyat")':
      '\'=HYPERLINK("http://example.invalid";"Fiyat")',
    "＝1+1": "'＝1+1",
    "\u200b=1+1": "'\u200b=1+1",
    '24" ekran, "ince" çerçeve; siyah': '24" ekran, "ince" çerçeve; siyah',
    "ĞÜŞİÖÇ ğüşıöç İğne Işık": "ĞÜŞİÖÇ ğüşıöç İğne Işık",
    "A=1, B=2; C+D": "A=1, B=2; C+D",
    "Pil 日本 😀 %50_x": "Pil 日本 😀 %50_x",
  };
  const reasons = {
    "=1+1": "'=1+1",
    "\t=1+1": "'\t=1+1",
    "\n=1+1": "'\n=1+1",
    "\r\nyeni satır": "'\r\nyeni satır",
    "\u00a0=1+1": "'\u00a0=1+1",
    "-5 fark": "'-5 fark",
    'Birinci satır\nİkinci; "satır", son':
      'Birinci satır\nİkinci; "satır", son',
    "Windows\r\nsatırı": "Windows\r\nsatırı",
  };
  const harmless = (text) => names[text] ?? reasons[text] ?? text;
  const dangerous = await addCategory("@Kategori");
  names["@Kategori"] = "'@Kategori";

  await check("T13: characters, line ends and formulas", async () => {
    const ids = [];
    for (const [index, name] of Object.keys(names)
      .filter((name) => name !== "@Kategori")
      .entries())
      ids.push(await addProduct(dangerous, `TH-${index}`, name));
    await addMovement(ids[0], "in", 100, at(3));
    for (const [index, reason] of Object.keys(reasons).entries())
      await addMovement(
        ids[0],
        index % 2 ? "adjustment_in" : "adjustment_out",
        index + 1,
        at(2, `12:0${index}`),
        reason,
      );
    const products = await report("urunler");
    assert.deepEqual(products.header, PRODUCT_HEADER);
    assert.equal(products.rows.length, 12);
    assert.deepEqual(
      products.rows,
      await expectedProducts(() => true, harmless),
    );
    const movements = await report("hareketler");
    assert.deepEqual(movements.header, MOVEMENT_HEADER);
    assert.equal(movements.rows.length, 9);
    assert.deepEqual(
      movements.rows,
      await expectedMovements(() => true, email, harmless),
    );
    // Real numbers stay numbers, the negative ones too.
    assert.deepEqual(
      movements.rows.map((row) => row[4]),
      [8, -7, 6, -5, 4, -3, 2, -1, 100],
    );
    // No text cell of any report can start a formula.
    const analysis = await report("analiz");
    for (const { rows } of [products, movements, analysis])
      for (const cell of rows.flat())
        if (typeof cell === "string")
          assert.doesNotMatch(cell, /^[\s\u200b]*[=+\-@＝＋－＠]|^[\t\r\n]/);
    assert.deepEqual(
      analysis.rows.map((row) => row[0]).sort(),
      products.rows.map((row) => row[0]).sort(),
    );
    // Kept for opening in a real spreadsheet; the address is a synthetic one.
    for (const name of ["urunler", "hareketler", "analiz"])
      await writeFile(
        `${output}/ornek-${name}.csv`,
        new Uint8Array(await (await get(name)).arrayBuffer()),
      );
  });
  await clearStock();

  // 70 products and more than 130 movements, on several pages of every list.
  const ids = [];
  for (let i = 0; i < 70; i++)
    ids.push(
      await addProduct(
        i % 3 ? devices : cables,
        `KR-${i}`,
        i % 4 ? `Ürün ${i % 20}` : "Aynı Ad",
        {
          minimum: (i * 7) % 60,
          lead: i % 11,
          safety: i % 4,
          tracking: at(24 + (i % 13), i % 3 ? "12:00" : "00:00"),
        },
      ),
    );
  for (const [i, id] of ids.entries())
    await addMovement(id, "opening", i % 9 ? 120 : 80, at(50));
  for (let i = 0; i < 60; i++)
    await addMovement(
      ids[i % 2 ? 1 : (i * 13) % 70],
      ["out", "in", "out", "adjustment_out", "out"][i % 5],
      1 + (i % 9),
      // Also the first and the last second of a day in Türkiye.
      i % 10 === 0
        ? at(i % 35, "00:00:00")
        : i % 10 === 1
          ? at(1 + (i % 35), "23:59:59.999")
          : at(1 + (i % 35), "10:00"),
      i % 5 === 3 ? "Sayım farkı" : null,
    );
  // Lower stock for some, so that every result of the analysis occurs.
  for (const [i, id] of ids.entries())
    if (i % 9 === 0) {
      await addMovement(id, "out", 20, at(5));
      const { rows } = await admin.query(
        "select current_stock::integer as stock from public.products where id = $1",
        [id],
      );
      await addMovement(
        id,
        "adjustment_out",
        rows[0].stock - (i % 2 ? 0 : 3),
        at(0, "00:00:01"),
        "Sayım farkı",
      );
    }
  await admin.query(
    "update public.products set archived_at = now() where id = any($1)",
    [ids.slice(60, 65)],
  );

  await check("products: every filter, all pages, same order", async () => {
    for (const [params, matches, pages] of [
      [{}, () => true, 3],
      [{ kategori: devices }, (p) => p.category_id === devices, 2],
      [{ stok: "kritik" }, (p) => !p.archived && p.stock <= p.minimum, 1],
      [{ ara: "AYNI" }, (p) => p.name === "Aynı Ad", 1],
      [
        { ara: "ürün 1", kategori: devices, stok: "" },
        (p) => p.name.startsWith("Ürün 1") && p.category_id === devices,
        1,
      ],
      [{ ara: "kr-6" }, (p) => p.sku.startsWith("KR-6"), 1],
    ]) {
      const file = await report("urunler", params);
      const expected = await expectedProducts(matches);
      assert.ok(expected.length > 0);
      assert.deepEqual(file.rows, expected, JSON.stringify(params));
      // The same rows in the same order as on the pages of the list.
      await open("urunler", params);
      const skus = await walk(".data-table tbody .sku");
      assert.equal(Math.ceil(skus.length / 25), pages, JSON.stringify(params));
      assert.deepEqual(
        skus,
        expected.map((row) => row[1]),
      );
    }
    // The page number and unknown parameters do not cut the report.
    assert.equal(
      (await report("urunler", { sayfa: "2", x: "1" })).rows.length,
      70,
    );
  });
  await check("movements: every filter, all pages, real stock", async () => {
    const product = ids[1];
    for (const [params, matches, least] of [
      [{}, () => true, 130],
      [{ tur: "opening" }, (m) => m.type === "opening", 70],
      [{ tur: "out" }, (m) => m.type === "out", 26],
      [{ gecmisUrun: product }, (m) => m.product_id === product, 26],
      [
        { gecmisUrun: product, tur: "in" },
        (m) => m.product_id === product && m.type === "in",
        2,
      ],
      [
        { ilk: dayAt(20), son: dayAt(2) },
        (m) => m.day >= dayAt(20) && m.day <= dayAt(2),
        20,
      ],
      [{ ilk: dayAt(0) }, (m) => m.day >= dayAt(0), 1],
      [{ son: dayAt(50) }, (m) => m.day <= dayAt(50), 70],
    ]) {
      const file = await report("hareketler", params);
      const expected = await expectedMovements(matches, email);
      assert.ok(expected.length >= least, JSON.stringify(params));
      assert.deepEqual(file.rows, expected, JSON.stringify(params));
      await open("hareketler", params);
      const total = expected.length.toLocaleString("tr-TR");
      await expect(page.locator(".report-download")).toContainText(
        `Bütün sayfalar: ${total} hareket`,
      );
      assert.deepEqual(
        await walk(".data-table tbody .sku"),
        expected.map((row) => row[2]),
      );
    }
  });
  await check("analysis: figures, results and empty cells", async () => {
    const expected = await expectedAnalysis();
    const all = await report("analiz");
    assert.deepEqual(all.header, ANALYSIS_HEADER);
    assert.deepEqual(
      all.rows.map((row) => row.slice(0, -1)),
      expected.map(({ cells }) => cells),
    );
    const counts = {};
    for (const [sonuc, matches] of [
      ["siparis", (p) => p.result === "siparis"],
      ["kritik", (p) => p.critical],
      ["yeterli", (p) => p.result === "yeterli"],
      ["cikis-yok", (p) => p.result === "cikis-yok"],
      ["veri-yok", (p) => p.result === "veri-yok"],
    ]) {
      const rows = expected.filter(matches).map(({ cells }) => cells);
      counts[sonuc] = rows.length;
      assert.ok(rows.length > 0, sonuc);
      assert.deepEqual(
        (await report("analiz", { sonuc })).rows.map((row) => row.slice(0, -1)),
        rows,
        sonuc,
      );
    }
    measurements.analysisRows = { all: all.rows.length, ...counts };
    // Not calculated is empty, never 0; the reason says why.
    for (const row of all.rows) {
      const missing = /^(Yeterli veri yok|Bu dönemde çıkış yok)$/.test(row[13]);
      for (const index of [8, 9, 12])
        assert.equal(row[index] === null, missing, row[1]);
      assert.ok(row[14].length > 0);
    }
    // The reasons are the sentences of the page.
    await open("analiz");
    const sentences = await page
      .locator(".reasons")
      .evaluateAll((lists) =>
        lists.map((list) =>
          [...list.children].map((item) => item.textContent).join(" "),
        ),
      );
    assert.equal(sentences.length, 25);
    assert.deepEqual(
      sentences,
      all.rows.slice(0, 25).map((row) => row[14]),
    );
  });

  await check("the link saves the filtered report from any page", async () => {
    requested.length = 0;
    const [products, movements, analysis] = [
      { kategori: devices },
      { tur: "opening" },
      { sonuc: "veri-yok" },
    ];
    for (const [name, params] of [
      ["urunler", { ...products, sayfa: "2" }],
      ["hareketler", { ...movements, sayfa: "2" }],
      ["analiz", analysis],
    ]) {
      await open(name, params);
      // Opening the page alone prepares nothing.
      await page.waitForLoadState("networkidle");
      assert.equal(requested.length, 0, name);
      const { sayfa, ...filter } = params;
      const file = await report(name, filter);
      const saved = await save(file.rows.length);
      assert.ok(saved.name.includes(name));
      assert.deepEqual(readCsv(saved.bytes), file);
      // The page and its filter stay.
      assert.equal(page.url(), address(pageUrl(name), params));
      assert.deepEqual(requested.splice(0), [address(reportUrl(name), filter)]);
    }
    // The page stays usable; a new filter removes the old message.
    await page.getByLabel("Analiz sonucu").selectOption("kritik");
    await page.getByRole("button", { name: "Filtrele" }).click();
    await expect(page.locator(".active-filters")).toContainText("Kritik");
    await expect(result).toBeEmpty();
  });
  await check("a typed but not applied filter is not used", async () => {
    await open("urunler", { ara: "kr-6" });
    await page.getByLabel("Ürün adı veya SKU").fill("olmayan");
    const file = readCsv((await save(11)).bytes);
    assert.equal(file.rows.length, 11);
  });
  await check("a report has movements newer than the open list", async () => {
    await open("hareketler");
    await next.click();
    await expect(position).toContainText("Sayfa 2 /");
    const before = (await report("hareketler")).rows.length;
    await page.locator("#hareket-urun").selectOption(ids[1]);
    await page.getByLabel("Hareket türü").selectOption("in");
    await page.getByLabel("Miktar (adet)").fill("4");
    await page.getByRole("button", { name: "Hareketi kaydet" }).click();
    await expect(page.locator("#hareket-sonuc")).toContainText("+4 adet");
    await expect(page.locator(".list-summary")).toContainText(
      "1 yeni hareket kaydedildi",
    );
    await expect(page.locator(".report-download")).toContainText(
      `Bütün sayfalar: ${before + 1} hareket`,
    );
    const file = readCsv((await save(before + 1)).bytes);
    assert.equal(file.rows[0][4], 4);
  });
  await check("keyboard: the link, its help and the result", async () => {
    await open("urunler", { stok: "kritik" });
    await page.getByRole("button", { name: "Filtrele" }).focus();
    await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
    await expect(link).toHaveAccessibleName("CSV indir");
    await expect(link).toHaveAccessibleDescription(
      /^Bütün sayfalar: \d+ ürün$/,
    );
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.keyboard.press("Enter"),
    ]);
    assert.equal(await download.failure(), null);
    await expect(page.getByRole("status")).toContainText("Rapor hazır");
    await expect(link).toBeFocused();
  });

  await check("unusable filters make no file", async () => {
    for (const [name, params, text] of [
      ["urunler", { kategori: "x" }, /kategori bulunamadı/],
      ["urunler", { stok: "az" }, /stok durumu seçin/],
      ["urunler", { ara: "a\u0000b" }, /geçersiz karakter/],
      ["urunler", { ara: "ş".repeat(201) }, /En fazla 200 karakter/],
      ["hareketler", { ilk: dayAt(1), son: dayAt(2) }, /ilk günden önce/],
      ["hareketler", { ilk: "2026-02-30" }, /Geçerli bir tarih/],
      ["hareketler", { tur: "satis" }, /hareket türü seçin/],
      ["hareketler", { gecmisUrun: randomUUID() }, /ürün bulunamadı/],
      ["analiz", { sonuc: "toString" }, /analiz sonucu seçin/],
      ["analiz", { kategori: randomUUID() }, /kategori bulunamadı/],
    ]) {
      await refused(name, params, 400, text);
      await open(name, params);
      await expect(page.getByText("Filtre uygulanmadı")).toBeVisible();
      await expect(link).toHaveCount(0);
    }
    for (const name of ["yok", "toString", "__proto__", "urunler%00"])
      await refused(name, {}, 404, /Böyle bir rapor yok/);
    // Like the page, the first of two equal parameters counts.
    const twice = await fetch(`${reportUrl("urunler")}?ara=kr-6&ara=kr-1`, {
      headers: { cookie: adminCookie },
    });
    assert.equal(twice.headers.get("x-row-count"), "11");
    assert.equal(
      (await get("urunler", {}, adminCookie, { method: "POST" })).status,
      405,
    );
  });
  await check("an empty result is explained", async () => {
    await open("urunler", { ara: "bulunmayan" });
    await expect(page.locator(".empty-state")).toContainText(
      "bu yüzden CSV raporu da yok",
    );
    await expect(link).toHaveCount(0);
    await refused("urunler", { ara: "bulunmayan" }, 404, /kayıt yok/);
    // The last matching product changes after the page was opened.
    const sku = "TEK-1";
    const id = await addProduct(cables, sku, "Tek Ürün");
    await open("urunler", { ara: sku });
    await admin.query("delete from public.products where id = $1", [id]);
    downloads.length = 0;
    await link.click();
    await expect(result.locator(".notice-error")).toContainText(
      "kayıt yok, dosya oluşturulmadı",
    );
    assert.equal(downloads.length, 0);
  });

  const secret = /KR-1|Aynı Ad|Sayım farkı|Çevre Birimleri|example\.invalid/;
  await check("only a permitted session gets a report", async () => {
    const forged = adminCookie.replace(/=.*/, `=${randomUUID()}.x`);
    const none = [];
    for (const name of ["urunler", "hareketler", "analiz"]) {
      for (const [cookie, status, text] of [
        ["", 401, /Oturumunuz kapalı/],
        [forged, 401, /Oturumunuz kapalı/],
        [outsiderCookie, 403, /yetkisi yok/],
      ])
        none.push(await refused(name, {}, status, text, cookie));
      // Neither does an outsider learn which filters or reports exist.
      none.push(await refused(name, { ara: "\u0000" }, 401, /kapalı/, ""));
      const allowed = await get(name);
      assert.match(await allowed.text(), secret);
      assert.equal(
        allowed.headers.get("cache-control"),
        "private, no-store",
        name,
      );
      assert.equal(
        allowed.headers.get("content-type"),
        "text/csv; charset=utf-8",
      );
      assert.equal(allowed.headers.get("x-content-type-options"), "nosniff");
      assert.match(
        allowed.headers.get("content-disposition"),
        /^attachment; filename="stockmind-[a-z]+-[\d-]+\.csv"$/,
      );
      assert.equal(allowed.headers.get("access-control-allow-origin"), null);
    }
    none.push(await refused("yok", {}, 401, /kapalı/, ""));
    try {
      await setActive(false);
      for (const name of ["urunler", "hareketler", "analiz"])
        none.push(await refused(name, {}, 403, /yetkisi yok/));
    } finally {
      await setActive(true);
    }
    for (const body of none) assert.doesNotMatch(body, secret);
  });
  await check("permission removed while a report is prepared", async () => {
    const lock = await admin.connect();
    try {
      await lock.query("begin");
      await lock.query("lock table public.categories in access exclusive mode");
      const answer = get("urunler");
      // Wait until the request, already allowed, really stands at the lock.
      await expect
        .poll(
          async () =>
            (
              await admin.query(
                "select count(*)::integer as n from pg_locks where not granted",
              )
            ).rows[0].n,
        )
        .toBe(1);
      await lock.query(
        "update public.allowed_users set is_active = false where user_id = $1",
        [identities[0]],
      );
      await lock.query("commit");
      const response = await answer;
      assert.equal(response.status, 403);
      assert.doesNotMatch(await response.text(), secret);
    } finally {
      await lock.query("rollback");
      lock.release();
      await setActive(true);
    }
    assert.equal((await get("urunler")).status, 200);
  });

  await check("waiting state; a second click starts nothing", async () => {
    const lock = await admin.connect();
    try {
      await open("urunler");
      requested.length = 0;
      await lock.query("begin");
      await lock.query("lock table public.products in access exclusive mode");
      await link.evaluate((element) => {
        element.click();
        element.click();
      });
      await expect(link).toHaveText("Hazırlanıyor…");
      await expect(link).toHaveAttribute("aria-disabled", "true");
      await link.dispatchEvent("click");
      const download = page.waitForEvent("download");
      await lock.query("rollback");
      await download;
      await expect(link).toHaveText("CSV indir");
      assert.equal(requested.length, 1);
    } finally {
      await lock.query("rollback");
      lock.release();
    }
  });
  await check("failures are told on the page and save no file", async () => {
    await open("urunler");
    downloads.length = 0;
    const failed = async (text) => {
      await link.click();
      await expect(result.locator(".notice-error")).toContainText(text);
      await expect(link).toHaveText("CSV indir");
      await expect(page.locator(".data-table tbody tr")).toHaveCount(25);
    };
    await admin.query("revoke select on public.products from authenticated");
    try {
      await failed("Rapor hazırlanamadı");
      const body = await refused("urunler", {}, 503, /hazırlanamadı/);
      assert.doesNotMatch(body, /permission|products|42501/);
    } finally {
      await admin.query("grant select on public.products to authenticated");
    }
    const route = "**/api/rapor/**";
    await page.route(route, (request) => request.abort());
    await failed("Bağlantınızı kontrol edip");
    await page.unroute(route);
    // Something else answered, for example a proxy with its own page.
    for (const status of [200, 502]) {
      await page.route(route, (request) =>
        request.fulfill({ status, contentType: "text/html", body: "<p>x</p>" }),
      );
      await failed("Rapor indirilemedi");
      await page.unroute(route);
    }
    try {
      await setActive(false);
      await failed("yetkisi yok");
    } finally {
      await setActive(true);
    }
    await page.setViewportSize({ width: 320, height: 900 });
    await admin.query(
      'delete from stockmind_auth.session where "userId" = $1',
      [identities[0]],
    );
    await failed("Oturumunuz kapalı");
    await result.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${output}/oturum-kapali-320.png` });
    await page.setViewportSize({ width: 1280, height: 720 });
    assert.equal(downloads.length, 0);
    await result.getByRole("link", { name: "Giriş yap" }).click();
    await expect(page).toHaveURL(/\/giris/);
    await logIn();
    await open("urunler");
    await save(70);
  });
  const cookie = await signIn(email);

  await check("layout at five widths", async () => {
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      for (const [name, params] of [
        ["urunler", { ara: "kr-6" }],
        ["hareketler", { tur: "adjustment_out", ilk: dayAt(0) }],
        ["analiz", { sonuc: "siparis" }],
      ]) {
        await open(name, params);
        await link.click();
        await expect(result).toContainText("Rapor hazır");
        const wide = await page.evaluate(() => {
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
        assert.deepEqual(wide, [], `${name} ${width}`);
        const height = await link.evaluate((item) => item.offsetHeight);
        assert.ok(height >= 44, `${name} ${width}: ${height}`);
        await shot(`${name}-${width}`);
      }
    }
    await page.setViewportSize({ width: 1280, height: 720 });
  });
  await check("a report changes no record", async () => {
    const state = async () =>
      (
        await admin.query(`select
          (select md5(string_agg(p::text, '|' order by id)) from public.products p) as products,
          (select md5(string_agg(m::text, '|' order by id)) from public.stock_movements m) as movements`)
      ).rows[0];
    const before = await state();
    for (const name of ["urunler", "hareketler", "analiz"])
      assert.equal((await get(name, {}, cookie)).status, 200);
    assert.deepEqual(await state(), before);
  });

  await check("50,000 rows are complete; one more is refused", async () => {
    await clearStock();
    await admin.query(
      `insert into public.products (category_id, sku, name)
       select $1, 'YK-' || lpad(i::text, 4, '0'), 'Yük Ürünü ' || md5(i::text)
       from generate_series(1, 5000) i`,
      [cables],
    );
    // One busy product has half of the movements.
    const add = (from, to) =>
      admin.query(
        `insert into public.stock_movements (request_id, product_id, created_by,
           movement_type, quantity, reason, occurred_at, created_at)
         select gen_random_uuid(),
           case when i % 2 = 0 then ids[1] else ids[1 + i % 5000] end, $1,
           'in', 1 + i % 3, 'Sentetik kayıt ' || i, at, at
         from (select array_agg(id order by sku) as ids from public.products) p,
           generate_series($2::integer, $3::integer) i,
           lateral (select now() - i * interval '1 minute' as at) t`,
        [identities[0], from, to],
      );
    const settle = async () => {
      await admin.query(
        `update public.products p set current_stock = m.stock
         from (select product_id, sum(quantity) as stock
               from public.stock_movements group by product_id) m
         where m.product_id = p.id`,
      );
      await admin.query("analyze public.stock_movements");
      await admin.query("analyze public.products");
    };
    await add(1, LIMIT);
    await settle();
    for (const [name, rows] of [
      ["urunler", 5000],
      ["analiz", 5000],
      ["hareketler", LIMIT],
    ]) {
      const times = [];
      let bytes;
      for (let i = 0; i < 4; i++) {
        const start = performance.now();
        const response = await get(name, {}, cookie);
        assert.equal(response.status, 200, name);
        bytes = new Uint8Array(await response.arrayBuffer());
        times.push(Math.round(performance.now() - start));
      }
      measurements[name] = { rows, bytes: bytes.length, ms: times };
      console.log(name, rows, bytes.length, times.join(" "));
      assert.ok(Math.max(...times) < 5000, `${name}: ${times}`);
      const file = readCsv(bytes);
      assert.equal(file.rows.length, rows);
      const expected =
        name === "urunler"
          ? await expectedProducts(() => true)
          : name === "analiz"
            ? (await expectedAnalysis()).map(({ cells }) => cells)
            : await expectedMovements(() => true, email);
      const got =
        name === "analiz" ? file.rows.map((r) => r.slice(0, -1)) : file.rows;
      for (const [index, row] of expected.entries())
        assert.deepEqual(got[index], row, `${name} ${index}`);
    }
    await open("hareketler");
    await expect(link).toBeVisible();
    await add(LIMIT + 1, LIMIT + 1);
    await settle();
    // The page was opened before the last movement; the server still refuses.
    downloads.length = 0;
    await link.click();
    await expect(result.locator(".notice-error")).toContainText(
      "50.000 satırdan uzun, dosya oluşturulmadı",
    );
    assert.equal(downloads.length, 0);
    await open("hareketler");
    await expect(link).toHaveCount(0);
    await expect(page.locator(".report-download")).toContainText(
      "CSV raporu en fazla 50.000 satır içerir",
    );
    await shot("sinir-1280");
    const response = await get("hareketler", {}, cookie);
    assert.equal(response.status, 422);
    assert.equal(response.headers.get("content-disposition"), null);
    // A narrower filter works again.
    const day = await get("hareketler", { ilk: dayAt(5) }, cookie);
    assert.equal(day.status, 200);
  });
  await check("no browser exceptions or external requests", async () => {
    assert.deepEqual(errors, []);
    assert.equal(external.size, 0);
  });
} catch (error) {
  failure = { check: currentCheck, error: error.code ?? error.name };
  // Assertion text can include tokens; only local synthetic UI text is shown.
  console.error(`FAIL ${currentCheck}: ${failure.error}`);
  if (process.env.STOCKMIND_TEST_DEBUG) console.error(error.stack);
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
      unit: "ms, four complete local downloads each; synthetic rows",
      ...measurements,
    },
    failure: failure ?? null,
    notRun: [
      "opening the files in Excel (done once by hand, see excel-sonuclar.json)",
      "a connection that breaks in the middle of a file",
      "Supabase/remote DB",
      "screen readers",
      "browsers besides Edge",
    ],
  };
  await writeFile(
    `${output}/sonuclar.json`,
    `${JSON.stringify(evidence, null, 2)}\n`,
  );
  await admin.end();
}
