import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { localConfig, localTarget } from "../src/lib/local/config.ts";
import { adminPool, createIdentity, provisioner } from "./lib/local-admin.mjs";
import { auditPage } from "./lib/page-audit.mjs";

// D14, T21: daily use with the keyboard, on narrow screens and in the empty,
// loading, error and success states, against real Next.js/PostgreSQL in the
// separate Test cluster. Credentials and cookies never enter evidence.
assert.equal(localTarget().name, "test", "Run through scripts/local-test.ps1.");
const config = localConfig();
const admin = await adminPool();
const output = "test-results/faz-14/kabul";
await mkdir(output, { recursive: true });
const pageUrl = (path) => `${config.origin}${path}`;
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
const one = async (sql, params) => (await admin.query(sql, params)).rows[0];
const addCategory = async (name) =>
  (
    await one("insert into public.categories(name) values ($1) returning id", [
      name,
    ])
  ).id;
const addProduct = async (category, sku, name, minimum = 0) =>
  (
    await one(
      `insert into public.products (category_id, sku, name, minimum_stock,
         lead_time_days, safety_days, tracking_started_at)
       values ($1, $2, $3, $4, 7, 3, now() - interval '60 days') returning id`,
      [category, sku, name, minimum],
    )
  ).id;
const sign = (type) => (["out", "adjustment_out"].includes(type) ? -1 : 1);
// Fixture with a chosen age; the application itself can only record "now".
async function addMovement(product, type, quantity, age, reason = null) {
  await admin.query(
    `insert into public.stock_movements (request_id, product_id, created_by,
       movement_type, quantity, reason, occurred_at, created_at)
     values (gen_random_uuid(), $1, $2, $3, $4, $5, now() - $6::interval, now())`,
    [product, identities[0], type, quantity, reason, age],
  );
  await admin.query(
    "update public.products set current_stock = current_stock + $2 where id = $1",
    [product, sign(type) * quantity],
  );
}
async function clearData() {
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
}

try {
  await check("empty separate Test database", async () => {
    assert.equal(config.database.port, 54330);
    const { count } = await one(`select
      (select count(*) from public.allowed_users) + (select count(*) from public.categories) +
      (select count(*) from public.products) + (select count(*) from public.stock_movements) +
      (select count(*) from stockmind_auth."user") as count`);
    assert.equal(Number(count), 0);
    started = true;
  });

  const provision = provisioner(config, admin);
  const password = randomBytes(30).toString("base64url");
  const email = `admin-${randomUUID().slice(0, 8)}@example.invalid`;
  identities.push(
    await createIdentity(provision, admin, { email, password, allowed: true }),
  );
  const clearLimits = () =>
    admin.query('delete from stockmind_auth."rateLimit"');

  browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || "msedge",
  });
  const errors = [];
  const external = new Set();
  const watch = (page) => {
    page.setDefaultTimeout(8000);
    page.on("pageerror", () => errors.push("pageerror"));
    page.on("request", (request) => {
      const target = new URL(request.url());
      if (/^https?:$/.test(target.protocol) && target.origin !== config.origin)
        external.add(target.origin);
    });
    return page;
  };
  const context = await browser.newContext({
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    acceptDownloads: true,
  });
  const page = watch(await context.newPage());
  const button = (name) => page.getByRole("button", { name, exact: true });
  const link = (name) => page.getByRole("link", { name, exact: true });
  const main = page.getByRole("main");
  const open = async (path) => {
    await page.goto(pageUrl(path));
    await page.waitForLoadState("networkidle");
  };

  // The first Tab must not come while only the loading text is there.
  const reload = async () => {
    await page.reload();
    await expect(button("Çıkış yap")).toBeVisible();
    await page.waitForLoadState("networkidle");
  };

  /**
   * Presses Tab until `target` has the focus. Every stop on the way must be on
   * the screen, uncovered, and carry the visible focus outline.
   */
  async function tabTo(target, key = "Tab") {
    for (let presses = 1; presses <= 90; presses++) {
      await page.keyboard.press(key);
      const stop = await page.evaluate(() => {
        const item = document.activeElement;
        if (!item || item === document.body) return null;
        const box = item.getBoundingClientRect();
        const style = getComputedStyle(item);
        const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
        const top = document.elementFromPoint(x, y);
        return {
          name: (item.getAttribute("aria-label") || item.textContent || item.id)
            .trim()
            .slice(0, 40),
          outline: `${style.outlineStyle} ${style.outlineWidth}`,
          shown: item.contains(top) || top?.contains(item) === true,
        };
      });
      if (stop) {
        assert.equal(stop.outline, "solid 2px", `focus outline: ${stop.name}`);
        assert.ok(stop.shown, `focus is covered: ${stop.name}`);
      }
      if (await target.evaluate((item) => item === document.activeElement))
        return presses;
    }
    throw new Error("The keyboard does not reach the control.");
  }
  const typeInto = async (target, text) => {
    await tabTo(target);
    await page.keyboard.press("Control+A");
    await page.keyboard.type(text);
  };
  // In a closed list a letter jumps to an option and the arrow goes on from it.
  const choose = async (target, text) => {
    await tabTo(target);
    const chosen = () =>
      target.evaluate((list) => list.selectedOptions[0].textContent);
    await page.keyboard.type(text[0]);
    for (let i = 0; i < 40 && !(await chosen()).includes(text); i++)
      await page.keyboard.press("ArrowDown");
    assert.ok((await chosen()).includes(text), text);
  };
  const press = async (target) => {
    await tabTo(target);
    await page.keyboard.press("Enter");
  };
  const goTo = async (name, narrow) => {
    if (narrow) await press(button("Gezinme menüsünü aç"));
    await press(
      narrow
        ? page.getByRole("dialog").getByRole("link", { name, exact: true })
        : page
            .getByRole("navigation", { name: "Ana gezinme" })
            .getByRole("link", { name, exact: true }),
    );
    await expect(
      page.getByRole("heading", { name, exact: true, level: 1 }),
    ).toBeVisible();
  };

  await check("wrong password keeps the address and says why", async () => {
    await clearLimits();
    await open("/giris");
    await typeInto(page.getByLabel("E-posta adresi"), email);
    await typeInto(page.getByLabel("Şifre", { exact: true }), "yanlis-sifre-1");
    await page.keyboard.press("Enter");
    const message = page.locator("#auth-message");
    await expect(message).toContainText("Giriş yapılamadı");
    await expect(message).toBeFocused();
    await expect(page.getByLabel("E-posta adresi")).toHaveValue(email);
    const field = page.getByLabel("Şifre", { exact: true });
    await expect(field).toHaveValue("");
    await expect(field).toHaveAccessibleDescription(/Giriş yapılamadı/);
  });

  /** The whole daily flow; nothing in it uses the mouse or `fill`. */
  async function dailyWork(width, height, suffix) {
    await page.setViewportSize({ width, height });
    const narrow = width < 1024;
    const category = `Kablo ${suffix}`;
    const product = `Uzatma ${suffix}`;
    const sku = `UZ-${suffix}`;
    const saved = page.locator("#hareket-sonuc");
    await clearLimits();
    await open("/giris");
    await typeInto(page.getByLabel("E-posta adresi"), email);
    await typeInto(page.getByLabel("Şifre", { exact: true }), password);
    await press(button("Giriş yap"));
    await expect(page).toHaveURL(pageUrl("/"));

    // The first stop of a page leads past the navigation.
    await reload();
    assert.equal(await tabTo(link("Ana içeriğe geç")), 1);
    await page.keyboard.press("Enter");
    await expect(main).toBeFocused();

    await goTo("Ürünler", narrow);
    await press(link("Kategorileri yönet →"));
    await typeInto(page.getByLabel("Yeni kategori adı"), category);
    await page.keyboard.press("Enter");
    await expect(page.locator("#kategori-sonuc")).toBeFocused();
    await expect(page.locator("#kategori-sonuc")).toContainText(category);

    await reload();
    await press(link("← Ürünlere dön"));
    await press(link("Yeni ürün ekle"));
    await typeInto(page.getByLabel("Ürün adı", { exact: true }), product);
    // Refused first: the focus goes to the field that is still empty.
    await page.keyboard.press("Enter");
    const skuField = page.getByLabel("Ürün kodu (SKU)");
    await expect(skuField).toBeFocused();
    await expect(skuField).toHaveAccessibleDescription(/Ürün kodunu/);
    await page.keyboard.type(sku);
    await choose(page.getByLabel("Kategori", { exact: true }), category);
    await typeInto(page.getByLabel("Minimum stok (adet)"), "10");
    await typeInto(page.getByLabel("Tedarik süresi (gün)"), "7");
    await typeInto(page.getByLabel("Güvenlik süresi (gün)"), "3");
    await press(button("Kaydet"));
    await expect(page.locator("#urun-eklendi")).toBeFocused();
    await expect(page.locator("#urun-eklendi")).toContainText(sku);

    await reload();
    await goTo("Stok hareketleri", narrow);
    for (const [type, quantity, reason, stock] of [
      ["Açılış stoğu", "20", "", 20],
      ["Stok girişi", "5", "Teslimat", 25],
      ["Stok çıkışı", "7", "Sevk", 18],
      ["Düzeltme girişi", "2", "Sayım farkı", 20],
      ["Düzeltme çıkışı", "3", "Sayım farkı", 17],
    ]) {
      await reload();
      await choose(page.locator("#hareket-urun"), product);
      await choose(page.locator("#hareket-tur"), type);
      await typeInto(page.locator("#hareket-miktar"), quantity);
      const field = page.locator("#hareket-aciklama");
      if (type === "Düzeltme girişi") {
        // A correction without its reason is refused beside the field.
        await press(button("Hareketi kaydet"));
        await expect(field).toBeFocused();
        await expect(field).toHaveAccessibleDescription(/gerekçe/i);
        await page.keyboard.type(reason);
      } else if (reason) await typeInto(field, reason);
      await press(button("Hareketi kaydet"));
      await expect(saved).toContainText(`yeni stok ${stock} adet`);
      await expect(saved).toBeFocused();
    }
    await choose(page.locator("#filtre-urun"), product);
    await choose(page.locator("#filtre-tur"), "Stok çıkışı");
    await press(button("Filtrele"));
    await expect(page.locator("#hareket-gecmisi")).toBeFocused();
    await expect(page.locator(".data-table tbody tr")).toHaveCount(1);

    const download = page.waitForEvent("download");
    await press(link("CSV indir"));
    assert.match(
      (await download).suggestedFilename(),
      /^stockmind-hareketler-.*\.csv$/,
    );
    await expect(page.locator(".report-result")).toContainText("1 satır");

    await reload();
    await press(button("Çıkış yap"));
    await expect(page.locator("#auth-message")).toHaveText(
      "Oturumunuz kapatıldı.",
    );
    // A finished sign-out is not shown as an error.
    await expect(page.locator("#auth-message")).toHaveClass(/notice-success/);
    await page.goto(pageUrl("/urunler"));
    await expect(page).toHaveURL(/\/giris/);

    const { rows } = await admin.query(
      `select m.movement_type as type, m.quantity::integer as quantity,
         p.current_stock::integer as stock
       from public.stock_movements m join public.products p on p.id = m.product_id
       where p.sku = $1 order by m.occurred_at, m.id`,
      [sku],
    );
    assert.deepEqual(
      rows.map(({ type, quantity }) => `${type} ${quantity}`),
      ["opening 20", "in 5", "out 7", "adjustment_in 2", "adjustment_out 3"],
    );
    assert.equal(rows[0].stock, 17);
  }
  await check("daily work with the keyboard only, 1440 px", () =>
    dailyWork(1440, 900, "G1"),
  );
  await check("daily work with the keyboard only, 320 px", () =>
    dailyWork(320, 640, "D1"),
  );

  const logIn = async () => {
    await clearLimits();
    await page.goto(pageUrl("/giris"));
    await page.getByLabel("E-posta adresi").fill(email);
    await page.getByLabel("Şifre", { exact: true }).fill(password);
    await button("Giriş yap").click();
    await expect(page).toHaveURL(pageUrl("/"));
  };
  await logIn();

  // 720 × 450 is what a 1440 × 900 window has left at 200 % zoom, and 320 is
  // what 1280 has at 400 %.
  const widths = [
    [1440, 900],
    [1024, 768],
    [768, 1024],
    [720, 450],
    [390, 844],
    [320, 640],
  ];
  const lowest = { text: 21, border: 21 };
  const titles = new Map();
  async function audit(name) {
    for (const [width, height] of widths) {
      await page.setViewportSize({ width, height });
      const result = await page.evaluate(auditPage);
      assert.deepEqual(result.problems, [], `${name} at ${width}`);
      lowest.text = Math.min(lowest.text, result.lowestText);
      lowest.border = Math.min(lowest.border, result.lowestBorder);
      titles.set(name, result.title);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  const shot = (name, width) =>
    page.setViewportSize({ width, height: 900 }).then(() =>
      page.screenshot({
        path: `${output}/${name}-${width}.png`,
        fullPage: true,
      }),
    );
  const lists = ["/urunler", "/hareketler", "/analiz"];

  await check("empty states say what to do next", async () => {
    await clearData();
    for (const [path, text, step] of [
      ["/urunler", "Henüz ürün yok", "Yeni ürün ekle"],
      ["/urunler/yeni", "Önce bir kategori ekleyin", "Kategorilere git"],
      ["/urunler/kategoriler", "Henüz kategori yok", null],
      ["/hareketler", "Etkin ürün yok", "Ürünlere git"],
      ["/analiz", "Değerlendirilecek ürün yok", null],
    ]) {
      await open(path);
      await expect(page.locator(".empty-state h2")).toHaveText(text);
      if (step)
        await expect(main.getByRole("link", { name: step })).toBeVisible();
      await audit(`empty ${path}`);
    }
    await open("/");
    await expect(main).toContainText("Henüz hareket yok.");
    await audit("empty /");
  });

  const accessories = await addCategory("Bilgisayar Aksesuarları");
  const cables = await addCategory("Kablo ve Bağlantı");
  await addCategory("Boş Kategori");
  const mouse = await addProduct(accessories, "SM-1001", "Kablosuz Mouse", 10);
  const keyboard = await addProduct(
    accessories,
    "SM-1002",
    "Mekanik Klavye",
    60,
  );
  const archived = await addProduct(cables, "SM-0900", "Eski Model Hub");
  await addMovement(mouse, "opening", 80, "50 days");
  await addMovement(keyboard, "opening", 60, "50 days");
  await addMovement(archived, "opening", 5, "50 days");
  for (let day = 1; day < 30; day++)
    await addMovement(mouse, "out", 2, `${day} days`, "Mağazaya sevk");
  await addMovement(mouse, "in", 12, "2 days", "Tedarikçi teslimatı");
  await addMovement(mouse, "adjustment_out", 1, "1 hour", "Sayım farkı");
  for (let i = 1; i <= 30; i++)
    await addProduct(cables, `KB-${i}`, `Örnek Ürün ${i}`, i % 3);
  await admin.query(
    "update public.products set archived_at = now() where id = $1",
    [archived],
  );

  const field = (id) => page.locator(id);
  const screens = {
    panel: () => open("/"),
    "panel, daily table": async () => {
      await open("/?donem=30");
      await page.getByText("Günlük tablo").click();
    },
    products: () => open("/urunler"),
    "products, second page": () => open("/urunler?sayfa=2"),
    "products, added": () => open(`/urunler?eklenen=${mouse}`),
    "new product": () => open("/urunler/yeni"),
    "new product, refused": async () => {
      await open("/urunler/yeni");
      await button("Kaydet").click();
      await expect(page.locator(".field-error")).toHaveCount(6);
    },
    "edit product": () => open(`/urunler/${mouse}`),
    "edit product, saved": async () => {
      await open(`/urunler/${mouse}`);
      await button("Değişiklikleri kaydet").click();
      await expect(field("#urun-sonuc")).toContainText("kaydedildi");
    },
    "archived product": () => open(`/urunler/${archived}`),
    "missing product": () => open(`/urunler/${randomUUID()}`),
    categories: () => open("/urunler/kategoriler"),
    "categories, refused": async () => {
      await open("/urunler/kategoriler");
      await field("#yeni-kategori").fill("Kablo ve Bağlantı");
      await button("Kategori ekle").click();
      await expect(field("#yeni-kategori")).toHaveAccessibleDescription(
        /zaten var/,
      );
    },
    "categories, rename and delete": async () => {
      await open("/urunler/kategoriler");
      await button("Kablo ve Bağlantı kategorisini düzenle").click();
      await button("Boş Kategori kategorisini sil").click();
      await expect(button("Evet, sil")).toBeVisible();
    },
    movements: () => open("/hareketler"),
    "movements, refused": async () => {
      await open(`/hareketler?urun=${mouse}`);
      await field("#hareket-tur").selectOption("out");
      await field("#hareket-miktar").fill("900");
      await button("Hareketi kaydet").click();
      await expect(field("#hareket-miktar")).toHaveAccessibleDescription(
        /çıkış yapılamaz/,
      );
    },
    "movements, filtered": () =>
      open(`/hareketler?gecmisUrun=${mouse}&tur=out&ilk=2026-01-01`),
    analysis: () => open("/analiz"),
    "analysis, method": async () => {
      await open("/analiz");
      await page.getByText("Nasıl hesaplanır?").click();
    },
    "report ready": async () => {
      await open("/urunler?stok=kritik");
      await link("CSV indir").click();
      await expect(page.locator(".report-result")).toContainText("Rapor hazır");
    },
    "unknown address": () => open("/olmayan-sayfa"),
  };
  await check(
    "contrast, targets, labels and width on every screen",
    async () => {
      for (const [name, show] of Object.entries(screens)) {
        await show();
        await audit(name);
      }
      // The sign-in page in a second, signed-out window.
      const visitor = await browser.newContext({ locale: "tr-TR" });
      const login = watch(await visitor.newPage());
      for (const path of ["/giris", "/urunler", "/giris?durum=cikis"]) {
        await login.goto(pageUrl(path));
        await expect(login.getByLabel("E-posta adresi")).toBeVisible();
        for (const [width, height] of widths) {
          await login.setViewportSize({ width, height });
          const { problems, title } = await login.evaluate(auditPage);
          assert.deepEqual(problems, [], `login ${path} at ${width}`);
          assert.equal(title, "Yönetici girişi | StockMind");
        }
      }
      await visitor.close();
      measurements.screens = titles.size;
      measurements.widths = widths.map(([width]) => width);
      measurements.lowestTextContrast = Number(lowest.text.toFixed(2));
      measurements.lowestControlBorderContrast = Number(
        lowest.border.toFixed(2),
      );
      // Browser tabs tell the pages apart.
      assert.equal(
        titles.get("unknown address"),
        "Sayfa bulunamadı | StockMind",
      );
      assert.equal(
        new Set(lists.map((path) => titles.get(`empty ${path}`))).size,
        3,
      );
    },
  );

  await check(
    "narrow table rows stay a table for assistive tools",
    async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await open("/urunler");
      const session = await context.newCDPSession(page);
      const { nodes } = await session.send("Accessibility.getFullAXTree");
      const count = (role) =>
        nodes.filter((node) => !node.ignored && node.role?.value === role)
          .length;
      // 25 products and the head, which only sighted users lose.
      assert.equal(count("table"), 1);
      assert.equal(count("row"), 26);
      assert.equal(count("columnheader"), 7);
      assert.equal(count("rowheader"), 25);
      await session.detach();
    },
  );

  await check("filters: no result and unusable values look alike", async () => {
    for (const [path, empty, invalid] of [
      ["/urunler", "?ara=bulunmaz", "?kategori=x"],
      [
        "/hareketler",
        "?ilk=2001-01-01&son=2001-01-02",
        "?ilk=2026-12-20&son=2026-12-01",
      ],
      ["/analiz", "?ara=bulunmaz", "?sonuc=x"],
    ]) {
      await open(path + empty);
      await expect(page.locator(".empty-state h2")).toHaveText(
        "Sonuç bulunamadı",
      );
      await expect(link("Filtreleri temizle")).toBeVisible();
      await audit(`no result ${path}`);
      await open(path + invalid);
      await expect(page.locator("main [role=alert]")).toContainText(
        "Filtre uygulanmadı.",
      );
      const wrong = page.locator("[aria-invalid]");
      await expect(wrong).toHaveCount(1);
      await expect(wrong).toHaveAccessibleDescription(/\S/);
      await expect(page.locator(".data-table")).toHaveCount(0);
      await audit(`unusable filter ${path}`);
    }
  });

  const heldWhile = async (run) => {
    const lock = await admin.connect();
    try {
      await lock.query("begin");
      await lock.query("lock table public.products in access exclusive mode");
      await run();
    } finally {
      await lock.query("rollback");
      lock.release();
    }
  };
  await check("loading is announced and keeps the navigation", async () => {
    for (const [path, text] of [
      ["/", "Panel verileri yükleniyor…"],
      ["/urunler", "Liste yükleniyor…"],
      ["/hareketler", "Sayfa yükleniyor"],
      ["/analiz", "Liste yükleniyor…"],
      [`/urunler/${mouse}`, "Sayfa yükleniyor"],
    ]) {
      await heldWhile(async () => {
        await page.goto(pageUrl(path), { waitUntil: "commit" });
        const status = page.locator("main [role=status]", { hasText: text });
        await expect(status).toBeVisible();
        await expect(button("Çıkış yap")).toBeVisible();
        const { problems } = await page.evaluate(auditPage);
        assert.deepEqual(problems, [], `loading ${path}`);
        if (path === "/hareketler") await shot("yukleniyor", 390);
      });
      await expect(page.getByText(text)).toHaveCount(0);
      await page.setViewportSize({ width: 1440, height: 900 });
    }
  });

  await check(
    "after a failure “Tekrar dene” brings the page back",
    async () => {
      for (const path of ["/", ...lists]) {
        await admin.query(
          "revoke select on public.products from authenticated",
        );
        try {
          await open(path);
          const alert = page.locator("main [role=alert]");
          await expect(alert).toContainText("Sayfa açılamadı");
          await expect(alert).not.toContainText(/permission|denied|products/i);
          await audit(`failure ${path}`);
          if (path === "/urunler") await shot("hata", 390);
          await page.setViewportSize({ width: 1440, height: 900 });
          // Still broken: the message stays instead of an empty page.
          const answer = page.waitForResponse(`${pageUrl(path)}?_rsc=*`);
          await button("Tekrar dene").click();
          await (await answer).finished();
          await page.waitForLoadState("networkidle");
          await expect(alert).toContainText("Sayfa açılamadı");
        } finally {
          await admin.query("grant select on public.products to authenticated");
        }
        await tabTo(button("Tekrar dene"));
        await page.keyboard.press("Enter");
        // The analysis lists the empty products first.
        await expect(main).toContainText(
          path === "/analiz" ? "Örnek Ürün 1" : "Kablosuz Mouse",
        );
        await expect(button("Tekrar dene")).toHaveCount(0);
      }
    },
  );

  await check("a double click or double Enter saves once", async () => {
    const count = async (table) =>
      Number((await one(`select count(*) from public.${table}`)).count);
    const before = {
      categories: await count("categories"),
      products: await count("products"),
      movements: await count("stock_movements"),
    };
    await open("/urunler/kategoriler");
    await field("#yeni-kategori").fill("Çift Tıklama");
    await button("Kategori ekle").dblclick();
    await expect(field("#kategori-sonuc")).toHaveClass(/notice-success/);
    await field("#yeni-kategori").fill("Çift Enter");
    await field("#yeni-kategori").press("Enter");
    await page.keyboard.press("Enter");
    await expect(field("#kategori-sonuc")).toContainText("Çift Enter");
    await expect(field("#kategori-sonuc")).toHaveClass(/notice-success/);
    assert.equal(await count("categories"), before.categories + 2);

    await open("/urunler/yeni");
    await field("#urun-ad").fill("Çift Ürün");
    await field("#urun-sku").fill("CIFT-1");
    await field("#urun-kategori").selectOption(cables);
    for (const id of ["minimumStock", "leadTimeDays", "safetyDays"])
      await field(`#urun-${id}`).fill("1");
    await button("Kaydet").dblclick();
    await expect(field("#urun-eklendi")).toContainText("CIFT-1");
    assert.equal(await count("products"), before.products + 1);

    const stockOf = async () =>
      (
        await one(
          "select current_stock::integer as stock from public.products where id = $1",
          [mouse],
        )
      ).stock;
    const stock = await stockOf();
    await open(`/hareketler?urun=${mouse}`);
    await field("#hareket-tur").selectOption("out");
    await field("#hareket-miktar").fill("3");
    const posted = page.waitForRequest((r) => r.method() === "POST");
    await button("Hareketi kaydet").dblclick();
    await expect(field("#hareket-sonuc")).toContainText("−3 adet");
    assert.equal(await stockOf(), stock - 3);
    assert.equal(await count("stock_movements"), before.movements + 1);

    // The same request again, twice at once, straight to the server.
    const request = await posted;
    const headers = await request.allHeaders();
    for (const name of Object.keys(headers))
      if (name.startsWith(":") || name === "content-length")
        delete headers[name];
    const answers = await Promise.all(
      [1, 2].map(() =>
        fetch(request.url(), {
          method: "POST",
          headers,
          body: request.postDataBuffer(),
        }).then((answer) => answer.text()),
      ),
    );
    for (const answer of answers)
      assert.match(answer, /daha önce kaydedilmişti/);
    assert.equal(await stockOf(), stock - 3);
    assert.equal(await count("stock_movements"), before.movements + 1);
  });

  await check(
    "menu: focus stays inside, Escape and resize close it",
    async () => {
      await page.setViewportSize({ width: 320, height: 640 });
      await open("/urunler");
      const opener = button("Gezinme menüsünü aç");
      const dialog = page.getByRole("dialog", { name: "StockMind" });
      await press(opener);
      await expect(dialog).toBeVisible();
      for (const key of ["Tab", "Shift+Tab"])
        for (let i = 0; i < 7; i++) {
          await page.keyboard.press(key);
          assert.ok(
            await dialog.evaluate((box) =>
              box.contains(document.activeElement),
            ),
          );
        }
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();
      await opener.click();
      await page.setViewportSize({ width: 1440, height: 900 });
      await expect(dialog).toBeHidden();
      // The last items stay reachable in a very low window.
      await page.setViewportSize({ width: 1440, height: 300 });
      const footer = page.locator(".sidebar-footer");
      await footer.scrollIntoViewIfNeeded();
      await expect(footer).toBeInViewport();
      await page.setViewportSize({ width: 1440, height: 900 });
    },
  );

  await check("nothing moves, also with reduced motion", async () => {
    for (const reducedMotion of ["reduce", "no-preference"]) {
      await page.emulateMedia({ reducedMotion });
      for (const path of ["/", ...lists]) {
        await open(path);
        const moving = await page.evaluate(() => [
          ...document.getAnimations().map(() => "animation"),
          ...[document.documentElement, ...document.querySelectorAll("*")]
            .filter((item) => {
              const style = getComputedStyle(item);
              return (
                Number.parseFloat(style.transitionDuration) > 0 ||
                style.animationName !== "none" ||
                style.scrollBehavior === "smooth"
              );
            })
            .map((item) => item.tagName),
        ]);
        assert.deepEqual(moving, [], `${path} ${reducedMotion}`);
      }
    }
  });

  await check("pictures of the finished screens", async () => {
    for (const [name, path, sizes] of [
      ["panel", "/", [1440, 320]],
      ["urunler", "/urunler", [1440, 768, 390]],
      ["hareketler", `/hareketler?urun=${mouse}`, [1440, 768, 320]],
      ["analiz", "/analiz", [1024]],
      ["bulunamadi", "/olmayan-sayfa", [390]],
    ])
      for (const width of sizes) {
        await page.setViewportSize({ width, height: 900 });
        await open(path);
        if (name === "hareketler") {
          await field("#hareket-tur").selectOption("out");
          await field("#hareket-miktar").fill("7");
        }
        await shot(name, width);
      }
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  await check(
    "5,000 products: movement form and filter stay usable",
    async () => {
      await admin.query(
        `insert into public.products (category_id, sku, name)
       select $1, 'YK-' || i, 'Yük Ürünü ' || md5(i::text)
       from generate_series(1, 5000) i`,
        [cables],
      );
      await admin.query("analyze public.products");
      const { active, stored } = await one(
        `select count(*) filter (where archived_at is null)::integer as active,
         count(*)::integer as stored from public.products`,
      );
      const cookie = (await context.cookies())
        .map(({ name, value }) => `${name}=${value}`)
        .join("; ");
      const times = [];
      let bytes = 0;
      for (let i = 0; i < 12; i++) {
        const start = performance.now();
        const answer = await fetch(pageUrl("/hareketler"), {
          headers: { cookie },
        });
        bytes = Buffer.byteLength(await answer.text());
        times.push(Math.round(performance.now() - start));
      }
      measurements.movementPage = {
        products: stored,
        milliseconds: times,
        kilobytes: Math.round(bytes / 1000),
      };
      console.log("movement page", times.join(" "), "ms", bytes, "bytes");
      // Two lists as server output used to need 4 MB; the limit is generous.
      assert.ok(bytes < 3_000_000, `${bytes} bytes`);
      assert.ok(Math.max(...times.slice(1)) < 1000, `${times}`);
      await open("/hareketler");
      // The first option is the empty choice; archived ones are filter only.
      await expect(page.locator("#hareket-urun option")).toHaveCount(
        active + 1,
      );
      await expect(page.locator("#filtre-urun option")).toHaveCount(stored + 1);
      await expect(page.locator("#hareket-urun")).not.toContainText("SM-0900");
      await expect(page.locator("#filtre-urun optgroup")).toHaveText(
        "Eski Model Hub (SM-0900)",
      );
      await field("#hareket-urun").selectOption(mouse);
      await field("#hareket-tur").selectOption("in");
      await field("#hareket-miktar").fill("4");
      await field("#filtre-urun").selectOption(archived);
      await button("Filtrele").click();
      await expect(page.locator(".active-filters")).toContainText("SM-0900");
      await expect(page.locator(".data-table tbody tr")).toHaveCount(1);
      // Filtering keeps the half-finished movement above it.
      await expect(field("#hareket-urun")).toHaveValue(mouse);
      await expect(field("#hareket-miktar")).toHaveValue("4");
    },
  );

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
    await clearData();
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
    notRun: [
      "screen readers",
      "forced colours, hover and disabled contrast",
      "real phones and touch",
      "browsers besides Edge",
      "Supabase/remote DB",
    ],
  };
  await writeFile(
    `${output}/sonuclar.json`,
    `${JSON.stringify(evidence, null, 2)}\n`,
  );
  await admin.end();
}
