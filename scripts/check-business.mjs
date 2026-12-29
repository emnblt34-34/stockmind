import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { expect } from "@playwright/test";
import { jobs } from "../src/lib/navigation.ts";
import { acceptance } from "./lib/acceptance.mjs";
import { setDemoLogin } from "./lib/local-admin.mjs";
import { auditPage } from "./lib/page-audit.mjs";

// The features added after D: quick entry, count, suppliers, orders, import,
// overview, valuation, settings and help, against real Next.js/PostgreSQL in
// the separate Test cluster. Expected figures are worked out by hand here.
await acceptance(
  {
    output: "test-results/gelistirme/islev",
    scope: "features after D; local production build and real PostgreSQL",
    notRun: [
      "a real barcode scanner (its keys were typed)",
      "a real printer (print layout only)",
      "real phones, browsers besides Edge, Supabase",
    ],
  },
  async (test) => {
    const { config, admin, check, one, openPage, logIn, output } = test;
    const url = (path) => `${config.origin}${path}`;
    const account = await test.addAccount(true);
    const page = await openPage();
    const button = (name) => page.getByRole("button", { name, exact: true });
    const main = page.getByRole("main");
    const open = async (path) => {
      await page.goto(url(path));
      await page.waitForLoadState("networkidle");
    };
    const stockOf = async (sku) =>
      (
        await one(
          "select current_stock::integer as stock from public.products where sku = $1",
          [sku],
        )
      ).stock;
    const count = async (table) =>
      (await one(`select count(*)::integer as n from public.${table}`)).n;
    const scan = async (text) => {
      await page.getByLabel("Barkod okutun veya ürün arayın").fill(text);
      await page.keyboard.press("Enter");
    };
    await logIn(page, account);

    await check("an empty shop shows three first steps", async () => {
      await expect(main).toContainText("Başlayalım: 3 adım");
      await expect(main.locator("[aria-current=step]")).toContainText(
        "Bir kategori ekleyin",
      );
      for (const [path, text] of [
        ["/hizli-islem", "Önce bir ürün ekleyin"],
        ["/sayim", "Önce bir ürün ekleyin"],
        ["/siparisler", "Henüz sipariş yok"],
        ["/siparisler/yeni", "Önce bir ürün ekleyin"],
        ["/faturalar", "Henüz fatura yok"],
        ["/faturalar/yeni", "Önce bir ürün ekleyin"],
        ["/tedarikciler", "Henüz tedarikçi yok"],
        ["/raporlar", "Rapor için ürün gerekli"],
      ]) {
        await open(path);
        await expect(page.locator(".empty-state h2")).toHaveText(text);
        assert.deepEqual((await page.evaluate(auditPage)).problems, [], path);
      }
    });

    await check(
      "import: every mistake is shown, nothing is saved",
      async () => {
        await open("/urunler/ice-aktar");
        await page
          .getByLabel("Tablo", { exact: true })
          .fill(
            "Ürün adı\tÜrün kodu\tKategori\tStok\tAlış fiyatı\nFare\tF-1\tAksesuar\t1.000\t\nKlavye\tF-1\tAksesuar\t5\t12.5\n\tK 1\t\t-1\t",
          );
        await button("Kontrol et").click();
        await expect(page.locator("#aktarim-sonuc")).toContainText(
          "3 satırda sorun var",
        );
        await expect(page.locator(".error-list")).toHaveCount(3);
        await expect(button("3 ürünü ekle")).toBeDisabled();
        assert.equal(await count("products"), 0);
        assert.equal(await count("categories"), 0);
      },
    );
    await check(
      "import: a Turkish Excel CSV is read and saved once",
      async () => {
        // The old Windows code page, as "CSV (noktalı virgülle ayrılmış)" writes.
        const table = [
          "Ürün adı;Ürün kodu;Kategori;Stok;Minimum stok;Tedarik süresi;Güvenlik süresi;Barkod;Raf;Alış fiyatı;Satış fiyatı",
          "Şarj Kablosu;ŞK;Kablo;1;0;0;0;;;;",
        ];
        const good = [
          table[0],
          "Işıklı Fare;fare-1;Aksesuar;10;4;7;3;20001;A-1;1.250,50;1.999,90",
          "Şarj Kablosu;KBL-1;Kablo;50;5;5;2;20002;B-1;40,00;99,90",
          "Eski Çanta;CNT-1;Çanta;8;0;0;0;;;100,00;",
        ];
        const encode = (lines) => {
          const turkish = { ğ: 240, ı: 253, ş: 254, Ğ: 208, İ: 221, Ş: 222 };
          return Buffer.from(
            [...lines.join("\r\n")].map((c) => turkish[c] ?? c.charCodeAt(0)),
          );
        };
        const choose = async (lines) => {
          await page.getByLabel("veya CSV dosyası seçin").setInputFiles({
            name: "liste.csv",
            mimeType: "text/csv",
            buffer: encode(lines),
          });
          await expect(page.getByLabel("Tablo", { exact: true })).toHaveValue(
            lines.join("\n"),
          );
        };
        await choose(table);
        await button("Kontrol et").click();
        // The three mistakes of the list before are gone.
        await expect(page.locator(".error-list")).toHaveCount(1);
        await expect(page.locator(".error-list")).toContainText("SKU harf");
        await choose(good);
        await button("Kontrol et").click();
        await expect(page.locator("#aktarim-sonuc")).toContainText(
          "3 satır hazır",
        );
        assert.equal(await count("products"), 0);
        await button("3 ürünü ekle").click();
        await expect(page.locator("#aktarim-sonuc")).toContainText(
          "3 ürün eklendi",
        );
        const { rows } = await admin.query(
          `select p.sku, p.name, c.name as category, p.current_stock::integer as stock,
           p.purchase_price::integer as buy, p.barcode, m.movement_type as type
         from public.products p join public.categories c on c.id = p.category_id
         left join public.stock_movements m on m.product_id = p.id order by p.sku`,
        );
        assert.deepEqual(
          rows.map((row) => Object.values(row)),
          [
            ["CNT-1", "Eski Çanta", "Çanta", 8, 10000, null, "opening"],
            [
              "FARE-1",
              "Işıklı Fare",
              "Aksesuar",
              10,
              125050,
              "20001",
              "opening",
            ],
            ["KBL-1", "Şarj Kablosu", "Kablo", 50, 4000, "20002", "opening"],
          ],
        );
        await choose(good);
        await button("Kontrol et").click();
        await expect(page.locator("#aktarim-sonuc")).toContainText(
          "3 satırda sorun var",
        );
        assert.equal(await count("products"), 3);
      },
    );

    await check("product form: price, barcode and shelf", async () => {
      await open("/urunler/yeni");
      await page.getByLabel("Ürün adı", { exact: true }).fill("Mousepad");
      await page.getByLabel("Ürün kodu (SKU)").fill("PAD-1");
      await page
        .getByLabel("Kategori", { exact: true })
        .selectOption({ label: "Aksesuar" });
      for (const name of [
        "Minimum stok (adet)",
        "Tedarik süresi (gün)",
        "Güvenlik süresi (gün)",
      ])
        await page.getByLabel(name).fill("0");
      await page.getByLabel("Barkod").fill("20001");
      await page.getByLabel("Alış fiyatı (₺)").fill("10.50");
      // The Enter of a scanner must not send the unfinished form.
      await page.getByLabel("Barkod").press("Enter");
      await expect(page).toHaveURL(url("/urunler/yeni"));
      await button("Kaydet").click();
      await expect(page.getByLabel("Alış fiyatı (₺)")).toBeFocused();
      await page.getByLabel("Alış fiyatı (₺)").fill("10,50");
      await button("Kaydet").click();
      await expect(page.getByLabel("Barkod")).toHaveAccessibleDescription(
        /başka bir üründe/,
      );
      await page.getByLabel("Barkod").fill("2000 3");
      await button("Kaydet").click();
      await expect(page.locator("#urun-eklendi")).toContainText("PAD-1");
      const saved = await one(
        "select barcode, purchase_price::integer as buy from public.products where sku = 'PAD-1'",
      );
      assert.deepEqual(saved, { barcode: "20003", buy: 1050 });
    });

    await check("quick sale: scanning counts up, all in one save", async () => {
      await open("/hizli-islem?islem=cikis");
      await scan("20001");
      await scan("20001");
      await scan("kbl-1");
      await scan("yok-boyle");
      await expect(page.locator(".picker-status")).toContainText("bulunamadı");
      await scan("a"); // several names contain it
      await expect(page.locator(".picker-status")).toContainText("listeden");
      await page.getByLabel("Barkod okutun veya ürün arayın").fill("");
      await page.getByLabel("Şarj Kablosu adedi", { exact: true }).fill("5");
      // 2 × 1.999,90 + 5 × 99,90 = 4.499,30
      await expect(page.locator(".summary-list")).toContainText("₺4.499,30");
      await expect(page.locator(".summary-total")).toContainText("7 adet");
      await page.getByLabel("Açıklama (isteğe bağlı)").fill("Mağaza satışı");
      await button("Çıkışı kaydet").click();
      await expect(page.locator("#hizli-sonuc")).toContainText(
        "2 ürün, toplam 7 adet",
      );
      assert.equal(await stockOf("FARE-1"), 8);
      assert.equal(await stockOf("KBL-1"), 45);
      const { n } = await one(
        "select count(*)::integer as n from public.stock_movements where movement_type = 'out' and reason = 'Mağaza satışı'",
      );
      assert.equal(n, 2);
    });
    await check("quick sale: one short product stops all of them", async () => {
      await scan("KBL-1");
      await scan("FARE-1");
      await page.getByLabel("Işıklı Fare adedi", { exact: true }).fill("9");
      await expect(main).toContainText("yetersiz");
      await button("Çıkışı kaydet").click();
      await expect(page.locator("#hizli-sonuc")).toContainText(
        "Yetersiz stok. Hiçbir ürün kaydedilmedi",
      );
      assert.equal(await stockOf("KBL-1"), 45);
      assert.equal(await stockOf("FARE-1"), 8);
      await page.getByLabel("Işıklı Fare adedi", { exact: true }).fill("8");
      await button("Çıkışı kaydet").click();
      await expect(page.locator("#hizli-sonuc")).toContainText("9 adet");
      assert.equal(await stockOf("FARE-1"), 0);
    });
    await check(
      "quick receipt, and a lost answer never counts twice",
      async () => {
        await open("/hizli-islem?islem=giris");
        await scan("FARE-1");
        await page.getByLabel("Işıklı Fare adedi", { exact: true }).fill("12");
        // The server saves, but its answer does not arrive.
        let lost = 0;
        await page.route("**/hizli-islem**", async (route) => {
          if (route.request().method() !== "POST" || lost > 0)
            return route.continue();
          lost += 1;
          await route.fetch();
          await route.abort();
        });
        await button("Girişi kaydet").click();
        await expect(page.locator("#hizli-sonuc")).toContainText(
          "doğrulanamadı",
        );
        assert.equal(await stockOf("FARE-1"), 12);
        await button("Girişi kaydet").click();
        await expect(page.locator("#hizli-sonuc")).toContainText(
          "ikinci kez eklenmedi",
        );
        await page.unroute("**/hizli-islem**");
        assert.equal(lost, 1);
        assert.equal(await stockOf("FARE-1"), 12);
      },
    );

    await check("count: differences become corrections", async () => {
      await open("/sayim");
      await page.getByLabel("Sayılan: Işıklı Fare").fill("10");
      await page.getByLabel("Sayılan: Şarj Kablosu").fill("47");
      await page.getByLabel("Sayılan: Eski Çanta").fill("8");
      await expect(main).toContainText("2 adet eksik");
      await expect(main).toContainText("3 adet fazla");
      await page.getByLabel("Sayım notu (isteğe bağlı)").fill("Yıl sonu");
      await button("Sayımı kaydet").click();
      await expect(page.locator("#sayim-sonuc")).toContainText(
        "3 üründen 2 tanesi düzeltildi. Eksik 2 adet, fazla 3 adet",
      );
      const { rows } = await admin.query(
        `select movement_type as type, quantity::integer as quantity, reason
         from public.stock_movements where movement_type like 'adjustment%'
         order by movement_type`,
      );
      assert.deepEqual(rows, [
        { type: "adjustment_in", quantity: 3, reason: "Stok sayımı: Yıl sonu" },
        {
          type: "adjustment_out",
          quantity: 2,
          reason: "Stok sayımı: Yıl sonu",
        },
      ]);
    });
    await check("count: a sale in between is noticed", async () => {
      await open("/sayim");
      await page.getByLabel("Sayılan: Işıklı Fare").fill("9");
      const other = await page.context().newPage();
      await other.goto(url("/hizli-islem"));
      await other.getByLabel("Barkod okutun veya ürün arayın").fill("FARE-1");
      await other.keyboard.press("Enter");
      await other.getByRole("button", { name: "Çıkışı kaydet" }).click();
      await expect(other.locator("#hizli-sonuc")).toContainText("1 adet");
      await other.close();
      await button("Sayımı kaydet").click();
      await expect(page.locator("#sayim-sonuc")).toContainText(
        "Siz sayarken bir ürünün stoğu değişti",
      );
      await expect(main).toContainText("Stok artık 9 adet");
      assert.equal(await stockOf("FARE-1"), 9);
    });

    await check("supplier: add, refuse the same name, edit", async () => {
      await open("/tedarikciler/yeni");
      await page.getByLabel("Firma adı").fill("Işık Toptan");
      await page.getByLabel("Telefon (isteğe bağlı)").fill("yok");
      await button("Kaydet").click();
      await expect(page.getByLabel("Telefon (isteğe bağlı)")).toBeFocused();
      await page.getByLabel("Telefon (isteğe bağlı)").fill("0212 555 01 01");
      await button("Kaydet").click();
      await expect(page.locator("#tedarikci-sonuc")).toContainText("eklendi");
      await open("/tedarikciler/yeni");
      await page.getByLabel("Firma adı").fill("IŞIK toptan");
      await button("Kaydet").click();
      await expect(main).toContainText("Bu adla bir tedarikçi zaten var");
      await page.getByLabel("Firma adı").fill("Silinecek Firma");
      await button("Kaydet").click();
      await page
        .getByRole("link", { name: "Silinecek Firma tedarikçisini düzenle" })
        .click();
      // One click only asks. It once deleted at once.
      await button("Tedarikçiyi sil").click();
      await page.waitForTimeout(700);
      await expect(button("Evet, sil")).toBeEnabled();
      assert.equal(await count("suppliers"), 2);
      await button("Evet, sil").click();
      await expect(page.locator("#tedarikci-sonuc")).toContainText("silindi");
      assert.equal(await count("suppliers"), 1);
    });

    const { id: supplier } = await one("select id from public.suppliers");
    await check("order: suggestions leave out what is on its way", async () => {
      // 60 issues in the last 30 full days = 2 a day; 7 + 3 days need 20.
      const { id } = await one(
        "select id from public.products where sku = 'FARE-1'",
      );
      await admin.query(
        `update public.products set tracking_started_at = now() - interval '60 days',
           created_at = now() - interval '60 days' where id = $1`,
        [id],
      );
      await admin.query(
        `insert into public.stock_movements (request_id, product_id, created_by,
           movement_type, quantity, occurred_at, created_at)
         values (gen_random_uuid(), $1, $2, 'in', 60, now() - interval '40 days', now()),
           (gen_random_uuid(), $1, $2, 'out', 60, now() - interval '5 days', now())`,
        [id, account.id],
      );
      await open(`/siparisler/yeni?tedarikci=${supplier}`);
      // The other one is the empty Mousepad: critical, but too new for an
      // amount, so that is left to the person.
      await button("Önerilenleri ekle (2)").click();
      await expect(
        page.getByLabel("Mousepad adedi", { exact: true }),
      ).toHaveValue("");
      await expect(page.locator(".order-total")).toContainText("Eksik");
      await button("Mousepad ürününü siparişten çıkar").click();
      // 20 needed - 9 in stock = 11.
      await expect(
        page.getByLabel("Işıklı Fare adedi", { exact: true }),
      ).toHaveValue("11");
      await expect(page.locator(".order-total")).toContainText("₺13.755,50");
      await scan("KBL-1");
      await page.getByLabel("Şarj Kablosu adedi", { exact: true }).fill("4");
      await page.getByLabel("Birim ₺: Şarj Kablosu").fill("38,25");
      await button("Taslak olarak kaydet").click();
      await expect(page.locator("#siparis-kaydedildi")).toContainText("Taslak");
      assert.equal(await count("purchase_orders"), 1);
      // A draft is not on its way: the suggestion stays.
      await open(`/siparisler/yeni?tedarikci=${supplier}`);
      await expect(button("Önerilenleri ekle (2)")).toBeEnabled();
    });
    const order = await one("select id, number from public.purchase_orders");
    await check("order: an old tab cannot replace a newer draft", async () => {
      const old = await page.context().newPage();
      const edit = async (tab, note) => {
        await tab.getByText("Taslağı düzenle").click();
        await tab.getByLabel("Not (isteğe bağlı)").fill(note);
      };
      await old.goto(`${config.origin}/siparisler/${order.id}`);
      await open(`/siparisler/${order.id}`);
      await edit(old, "eski sekme");
      await edit(page, "yeni sekme");
      await button("Taslak olarak kaydet").click();
      await expect(page.locator("#siparis-kaydedildi")).toContainText("Taslak");
      const saved = () =>
        one(
          "select note, status, revision from public.purchase_orders where id = $1",
          [order.id],
        );
      const expected = { note: "yeni sekme", status: "draft", revision: 2 };
      await expect.poll(saved).toEqual(expected);
      // Twice, because a refresh in between must not let it through.
      for (const name of [
        "Taslak olarak kaydet",
        "Siparişi verildi olarak kaydet",
      ]) {
        await old.getByRole("button", { name }).click();
        await expect(old.locator("#siparis-sonuc")).toContainText(
          "başka bir sekmede",
        );
        await expect(old.getByRole("button", { name })).toBeEnabled();
        assert.deepEqual(await saved(), expected);
      }
      await old.close();
    });
    await check("order: placed, printed, received in parts", async () => {
      await open(`/siparisler/${order.id}`);
      await button("Siparişi verdim").click();
      await expect(page.locator("#durum-sonuc")).toContainText("verildi");
      await page.emulateMedia({ media: "print" });
      await expect(page.locator(".desktop-sidebar")).toBeHidden();
      await expect(button("Yazdır")).toBeHidden();
      await expect(main).toContainText("Işık Toptan");
      await page.emulateMedia({ media: "screen" });
      await open(`/siparisler/yeni?tedarikci=${supplier}`);
      await expect(button("Önerilenleri ekle (1)")).toBeEnabled();

      await open(`/siparisler/${order.id}`);
      await page
        .getByLabel("Işıklı Fare: gelen adet", { exact: true })
        .fill("12");
      await button("Gelenleri stoğa ekle").click();
      await expect(page.locator("#teslim-sonuc")).toContainText(
        "Hiçbir ürün kaydedilmedi",
      );
      assert.equal(await stockOf("FARE-1"), 9);
      await page
        .getByLabel("Işıklı Fare: gelen adet", { exact: true })
        .fill("6");
      await button("Gelenleri stoğa ekle").click();
      await expect(page.locator("#teslim-sonuc")).toContainText(
        "6 adet stoğa eklendi. Kalan ürünler bekleniyor.",
      );
      await expect(main.locator(".badge").first()).toHaveText("Kısmen geldi");
      await button("Hepsi geldi").click();
      await button("Gelenleri stoğa ekle").click();
      await expect(page.locator("#teslim-sonuc")).toContainText(
        "Sipariş tamamlandı",
      );
      assert.equal(await stockOf("FARE-1"), 20);
      assert.equal(await stockOf("KBL-1"), 51);
      const { n } = await one(
        "select count(*)::integer as n from public.stock_movements where reason = $1",
        [`Sipariş #${order.number} teslimatı`],
      );
      assert.equal(n, 3);
    });
    await check("order: late is shown first, cancel asks once", async () => {
      await open(`/siparisler/yeni?tedarikci=${supplier}`);
      await scan("KBL-1");
      await page
        .getByLabel("Beklenen teslim günü (isteğe bağlı)")
        .fill("2026-01-05");
      await button("Siparişi verildi olarak kaydet").click();
      await expect(page.locator("#siparis-kaydedildi")).toContainText("yolda");
      await open("/");
      await expect(page.locator(".task-list li").first()).toContainText(
        "1 sipariş gecikti",
      );
      await open("/siparisler?durum=ordered");
      await expect(page.locator(".badge")).toHaveText("Gecikti");
      await page.getByRole("link", { name: /numaralı siparişi aç/ }).click();
      await button("Siparişi iptal et").click();
      await button("Evet, iptal et").click();
      await expect(page.locator("#durum-sonuc")).toContainText("iptal edildi");
      assert.equal(await stockOf("KBL-1"), 51);
      // The used supplier stays, because the orders name it.
      await open(`/tedarikciler/${supplier}`);
      await button("Tedarikçiyi sil").click();
      await button("Evet, sil").click();
      await expect(page.locator("#tedarikci-silinmedi")).toContainText(
        "Tedarikçi silinmedi",
      );
    });

    await check("product overview: figures, days and reasons", async () => {
      const { id } = await one(
        "select id from public.products where sku = 'FARE-1'",
      );
      await open(`/urunler/${id}/ozet`);
      const figures = page.locator(".figure-grid");
      await expect(figures).toContainText("20 adet");
      await expect(figures).toContainText("₺25.010,00"); // 20 × 1.250,50
      // Five days ago 60 went out; since then +12 −2 −8 −2 −1 +11 and +10.
      await expect(main).toContainText("günde 2,0 adet");
      await expect(main).toContainText("eldeki stok bunu karşılıyor");
    });
    await check("valuation: page, classes and CSV agree", async () => {
      await open("/raporlar");
      // 20 × 1.250,50 + 51 × 40 + 8 × 100 + 0 × 10,50 = 27.850,00
      const figures = page.locator(".figure-grid");
      await expect(figures).toContainText("₺27.850,00");
      // 20 × 749,40 + 51 × 59,90 = 18.042,90; the bag has no sale price.
      await expect(figures).toContainText("₺18.042,90");
      const first = page.locator(".data-table tbody tr").first();
      await expect(first).toContainText("Işıklı Fare");
      await expect(first).toContainText("A sınıfı");
      const download = page.waitForEvent("download");
      await page.getByRole("link", { name: "CSV indir", exact: true }).click();
      const text = await readFile(await (await download).path(), "utf8");
      assert.match(
        text,
        /"Işıklı Fare";"FARE-1";"Aksesuar";20;1250,5;1999,9;25010;/,
      );
      assert.equal(text.trim().split("\r\n").length, 5);
    });

    // Before and after are equal: the cancelled invoice gives its stock back.
    let invoice;
    await check("invoice: totals, stock, no second one, cancel", async () => {
      const before = [await stockOf("FARE-1"), await stockOf("KBL-1")];
      await open("/faturalar/yeni");
      await page.getByLabel("Firma", { exact: true }).fill("Işık Toptan");
      await page.getByLabel("Fatura no").fill("ALF-77");
      await scan("FARE-1");
      await page.getByLabel("Işıklı Fare adedi", { exact: true }).fill("3");
      await page.getByLabel("Birim ₺: Işıklı Fare").fill("149,90");
      await scan("KBL-1");
      await page.getByLabel("Birim ₺: Şarj Kablosu").fill("0,05");
      await page.getByLabel("KDV: Şarj Kablosu").selectOption("10");
      // 449,70 + 0,05; VAT 89,94 + 0,01.
      const total = page.locator("#fatura-toplam");
      await expect(total).toContainText("₺449,75");
      await expect(total).toContainText("₺89,95");
      await expect(total).toContainText("₺539,70");
      await button("Faturayı kaydet").click();
      await expect(page.locator("#fatura-kaydedildi")).toContainText(
        "stoğa girdi",
      );
      await expect(page.locator(".invoice-total")).toContainText("₺539,70");
      invoice = await one("select id from public.invoices");
      assert.equal(await stockOf("FARE-1"), before[0] + 3);
      assert.equal(await stockOf("KBL-1"), before[1] + 1);

      // The same paper again, written a little differently.
      await open("/faturalar/yeni");
      await page.getByLabel("Firma", { exact: true }).fill("IŞIK toptan");
      await page.getByLabel("Fatura no").fill("alf-77");
      await scan("FARE-1");
      await button("Faturayı kaydet").click();
      await expect(page.locator("#fatura-sonuc")).toContainText(
        "zaten kayıtlı",
      );
      assert.equal(await stockOf("FARE-1"), before[0] + 3);

      // A sale of more than there is saves neither invoice nor stock.
      await page.getByText("Satış faturası").click();
      await page.getByLabel("Fatura no").fill("SF-1");
      await page.getByLabel("Işıklı Fare adedi", { exact: true }).fill("9999");
      await button("Faturayı kaydet").click();
      await expect(page.locator("#fatura-sonuc")).toContainText(
        "Yetersiz stok",
      );
      assert.equal(await count("invoices"), 1);
      // Without the stock box the paper alone is kept.
      await page.getByLabel("Stoğu da güncelle").uncheck();
      await button("Faturayı kaydet").click();
      await expect(page.locator("#fatura-kaydedildi")).toContainText(
        "Stok değiştirilmedi",
      );
      assert.equal(await stockOf("FARE-1"), before[0] + 3);

      await open(`/faturalar/${invoice.id}`);
      await button("Faturayı iptal et").click();
      await page.waitForTimeout(500);
      await expect(button("Evet, iptal et")).toBeEnabled();
      await button("Evet, iptal et").click();
      await expect(page.locator("#fatura-iptal")).toContainText("geri alındı");
      assert.equal(await stockOf("FARE-1"), before[0]);
      assert.equal(await stockOf("KBL-1"), before[1]);
      await open("/faturalar");
      await expect(page.locator("tbody tr")).toHaveCount(2);
      await expect(main).toContainText("İptal edildi");
    });

    await check("search box: Ctrl+K finds a task and a product", async () => {
      await open("/");
      await page.keyboard.press("Control+k");
      const box = page.getByLabel("Ne arıyorsunuz?");
      await expect(box).toBeFocused();
      await page.keyboard.type("SAYIM");
      await expect(page.getByRole("dialog")).toContainText("Rafı say");
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(url("/sayim"));
      await expect(page.locator("main h1")).toHaveText("Stok sayımı");
      await page.waitForLoadState("networkidle");
      await page.keyboard.press("Control+k");
      await expect(box).toBeFocused();
      await expect(box).toHaveValue("");
      await page.keyboard.type("20002");
      await expect(box).toHaveValue("20002");
      await expect(page.getByRole("dialog")).toContainText("Şarj Kablosu");
      assert.deepEqual((await page.evaluate(auditPage)).problems, []);
      await page.keyboard.press("Enter");
      await expect(
        page.getByRole("heading", { level: 1, name: "Şarj Kablosu" }),
      ).toBeVisible();
    });
    await check("every task of the help page leads somewhere", async () => {
      await open("/yardim");
      await expect(page.locator(".job-grid li")).toHaveCount(jobs.length);
      for (const { href } of jobs) {
        await open(href);
        await expect(page.locator("main h1")).toBeVisible();
        const { hash } = new URL(url(href));
        if (hash) await expect(page.locator(hash)).toBeVisible();
      }
    });

    await check("settings: business name and theme stay", async () => {
      await open("/ayarlar");
      await page.getByLabel("İşletme adı").fill("Deneme Mağazası");
      await button("Bilgileri kaydet").click();
      await expect(page.locator("#isletme-sonuc")).toContainText("kaydedildi");
      await expect(page.locator(".sidebar-business")).toContainText(
        "Deneme Mağazası",
      );
      const colour = () =>
        page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      const light = await colour();
      await page.getByRole("button", { name: /^Koyu/ }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "koyu");
      const dark = await colour();
      assert.notEqual(dark, light);
      await open("/urunler");
      assert.equal(await colour(), dark);
    });
    await check("settings: the password changes, others are out", async () => {
      const second = await openPage();
      await logIn(second, account);
      await open("/ayarlar");
      const fill = async (current, next, again) => {
        await page.getByLabel("Şimdiki şifre").fill(current);
        await page.getByLabel("Yeni şifre", { exact: true }).fill(next);
        await page.getByLabel("Yeni şifre, tekrar").fill(again);
        await button("Şifreyi değiştir").click();
      };
      await fill(account.password, "kisa", "kisa");
      await expect(page.locator("#sifre-sonuc")).toContainText("düzeltin");
      await fill("yanlis-bir-sifre", "yeni-uzun-sifre-1", "yeni-uzun-sifre-1");
      await expect(
        page.getByLabel("Şimdiki şifre"),
      ).toHaveAccessibleDescription(/yanlış/);
      await fill(account.password, "yeni-uzun-sifre-1", "yeni-uzun-sifre-1");
      await expect(page.locator("#sifre-degisti")).toContainText(
        "Şifreniz değişti",
      );
      await expect(page.locator("#sifre-degisti")).toBeFocused();
      await page.reload();
      // While it loads, the page has other headings for a moment.
      await expect(
        page.getByRole("heading", { level: 1, name: "Ayarlar" }),
      ).toBeVisible();
      await second.goto(url("/urunler"));
      await expect(second).toHaveURL(/\/giris/);
      account.password = "yeni-uzun-sifre-1";
      await logIn(second, account);
      await button("Diğer oturumları kapat").click();
      await expect(page.locator("#oturum-sonuc")).toContainText("kapatıldı");
      await second.goto(url("/urunler"));
      await expect(second).toHaveURL(/\/giris/);
      await second.context().close();
    });

    await check("both themes at six widths on every page", async () => {
      const { id } = await one(
        "select id from public.products where sku = 'FARE-1'",
      );
      const paths = [
        "/",
        "/hizli-islem",
        "/urunler",
        "/urunler/yeni",
        "/urunler/ice-aktar",
        "/urunler/kategoriler",
        `/urunler/${id}`,
        `/urunler/${id}/ozet`,
        "/hareketler",
        "/sayim",
        "/siparisler",
        "/faturalar",
        "/faturalar/yeni",
        `/faturalar/${invoice.id}`,
        `/siparisler/yeni?urun=${id}`,
        `/siparisler/${order.id}`,
        "/tedarikciler",
        `/tedarikciler/${supplier}`,
        "/analiz",
        "/raporlar",
        "/ayarlar",
        "/yardim",
      ];
      const problems = [];
      const cookies = (await page.context().cookies()).filter(
        ({ name }) => name !== "stockmind-tema",
      );
      // Independent pages, so both themes can be measured at the same time.
      await Promise.all(
        ["acik", "koyu"].map(async (theme) => {
          const view = await openPage();
          await view
            .context()
            .addCookies([
              ...cookies,
              { name: "stockmind-tema", value: theme, url: config.origin },
            ]);
          for (const path of paths) {
            await view.goto(url(path));
            await view.waitForLoadState("networkidle");
            for (const width of [1440, 1024, 768, 720, 390, 320]) {
              await view.setViewportSize({ width, height: 900 });
              const result = await view.evaluate(auditPage);
              for (const problem of result.problems)
                problems.push(`${theme} ${width} ${path}: ${problem}`);
            }
            if (path === "/") {
              await view.setViewportSize({ width: 390, height: 844 });
              await view.screenshot({ path: `${output}/panel-${theme}.png` });
            }
          }
          await view.context().close();
        }),
      );
      assert.deepEqual(problems, []);
    });

    await check("demo login: admin/admin replaces the old one", async () => {
      const id = await setDemoLogin(test.provision, admin);
      assert.equal(id, account.id);
      await page.goto(url("/"));
      await expect(page).toHaveURL(/\/giris/);
      const attempt = async (name, password) => {
        await test.clearLimits();
        await page.getByLabel("E-posta adresi").fill(name);
        await page.getByLabel("Şifre", { exact: true }).fill(password);
        await button("Giriş yap").click();
      };
      for (const [name, password] of [
        [account.email, account.password],
        ["admin", "Admin"],
        ["yonetici", "admin"],
      ]) {
        await attempt(name, password);
        await expect(page.locator("#auth-message")).toContainText(
          /Giriş yapılamadı|Geçerli bir e-posta/,
        );
      }
      await attempt(" Admin ", "admin");
      await expect(page).toHaveURL(url("/"));
    });

    await check("every balance equals its movements", async () => {
      const { rows } = await admin.query(
        `select p.sku from public.products p where p.current_stock <> (
           select coalesce(sum(public.stock_movement_sign(movement_type) * quantity), 0)
           from public.stock_movements where product_id = p.id)`,
      );
      assert.deepEqual(rows, []);
    });
    await check("no browser error and no external request", async () => {
      assert.deepEqual(test.errors, []);
      assert.deepEqual([...test.external], []);
    });
  },
);
