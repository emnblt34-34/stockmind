import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";
import { expect } from "@playwright/test";
import { Pool } from "pg";
import { acceptance } from "./lib/acceptance.mjs";

// Attacks the running app the way somebody without rights, or with a stolen or
// tampered request, would: against the local production build in the separate
// Test cluster only. After every attack the stored data must be unchanged.
const SECRET = "GIZLI-ISARET-7431";
const SCRIPT = `<img src=x onerror="window.__xss=1"><script>window.__xss=1</script>`;
// What an answer must never tell: code places, SQL and the inner schema.
const INTERNAL =
  /node_modules|\.next[\\/]|at \w+ \(|stockmind_auth|select .+ from |syntax error|violates|ECONNREFUSED|SCRAM/i;

await acceptance(
  {
    output: "test-results/gelistirme/guvenlik",
    scope: "attacks on the local production build and its real PostgreSQL",
    notRun: [
      "HTTPS, HSTS and network attacks (local HTTP only)",
      "denial of service",
      "Supabase and the public server, which do not exist yet",
      "an independent professional penetration test",
    ],
  },
  async (test) => {
    const { config, admin, browser, check, one, openPage, logIn } = test;
    const { origin } = config;
    const app = new Pool({ ...config.database, ...config.app, max: 30 });
    const account = await test.addAccount(true);
    const outsider = await test.addAccount(false);
    const page = await openPage();
    await logIn(page, account);

    const insert = async (table, columns, values) =>
      (
        await one(
          `insert into public.${table} (${columns}) values
             (${values.map((_, index) => `$${index + 1}`)}) returning id`,
          values,
        )
      ).id;
    const category = await insert("categories", "name", [`${SECRET} kategori`]);
    const supplier = await insert("suppliers", "name, note", [
      `${SECRET} firma`,
      SCRIPT,
    ]);
    const product = await insert(
      "products",
      "category_id, name, sku, supplier_id, purchase_price, shelf",
      [category, `${SECRET} ${SCRIPT}`, "GZL-1", supplier, 100, "<b>A</b>"],
    );
    await admin.query(
      "insert into public.products (category_id, name, sku, purchase_price) values ($1, '=HYPERLINK(\"http://x\")', 'GZL-2', 5)",
      [category],
    );
    await admin.query("update public.business_settings set name = $1", [
      `${SECRET} ${SCRIPT}`.slice(0, 100),
    ]);
    const stock = async (id = product) =>
      Number(
        (
          await one("select current_stock from public.products where id = $1", [
            id,
          ])
        ).current_stock,
      );
    const cookieOf = async (from) =>
      (await from.context().cookies())
        .map(({ name, value }) => `${name}=${value}`)
        .join("; ");
    let cookie = await cookieOf(page);

    /** Changes when any business row changes. */
    const tables = [
      "allowed_users",
      "business_settings",
      "categories",
      "invoice_lines",
      "invoices",
      "products",
      "purchase_orders",
      "purchase_order_lines",
      "stock_batches",
      "stock_movements",
      "suppliers",
    ];
    const fingerprint = async () => {
      const parts = [];
      for (const table of tables)
        parts.push(
          (
            await one(
              `select md5(coalesce(string_agg(t::text, '|' order by t::text), '')) as sum from public.${table} t`,
            )
          ).sum,
        );
      return parts.join();
    };
    const unchanged = async (attack, name) => {
      const before = await fingerprint();
      const result = await attack();
      assert.equal(await fingerprint(), before, `data changed: ${name}`);
      return result;
    };
    const send = async (path, options = {}) => {
      const response = await fetch(`${origin}${path}`, {
        redirect: "manual",
        ...options,
      });
      return {
        status: response.status,
        headers: response.headers,
        text: await response.text(),
      };
    };

    // The request of a real save, as the browser sends it.
    const capture = async (path, act) => {
      await page.goto(`${origin}${path}`);
      await page.waitForLoadState("networkidle");
      const posted = page.waitForRequest(
        (request) =>
          request.method() === "POST" && request.url().startsWith(origin),
      );
      await act();
      const request = await posted;
      const headers = await request.allHeaders();
      return {
        path: new URL(request.url()).pathname,
        action: headers["next-action"],
        type: headers["content-type"],
        tree: headers["next-router-state-tree"],
        body: request.postData(),
      };
    };
    const callAction = (saved, body, extra = {}) =>
      send(saved.path, {
        method: "POST",
        headers: {
          Accept: "text/x-component",
          "Next-Action": saved.action,
          ...(saved.tree && { "Next-Router-State-Tree": saved.tree }),
          "Content-Type": saved.type ?? "text/plain;charset=UTF-8",
          Origin: origin,
          Cookie: cookie,
          ...extra,
        },
        body,
      });
    const receipt = await capture("/hizli-islem?islem=giris", async () => {
      await page.getByLabel("Barkod okutun veya ürün arayın").fill("GZL-1");
      await page.keyboard.press("Enter");
      await page.getByRole("button", { name: "Girişi kaydet" }).click();
      await expect(page.locator("#hizli-sonuc")).toContainText("1 adet");
    });
    assert.equal(await stock(), 1);

    const order = randomUUID();
    await admin.query(
      "insert into public.purchase_orders (id, supplier_id, created_by, note) values ($1, $2, $3, $4)",
      [order, supplier, account.id, SCRIPT],
    );
    await admin.query(
      "insert into public.purchase_order_lines (order_id, product_id, quantity) values ($1, $2, 3)",
      [order, product],
    );
    const invoice = randomUUID();
    await admin.query(
      `insert into public.invoices (id, kind, number, party, issued_on, note, moves_stock, created_by)
       values ($1, 'sale', $2, $3, '2026-01-05', $4, false, $5)`,
      [invoice, "GZL-F1", `${SECRET} ${SCRIPT}`, SCRIPT, account.id],
    );
    await admin.query(
      "insert into public.invoice_lines values ($1, $2, 1, 100, 20)",
      [invoice, product],
    );
    const paths = [
      "/",
      "/hizli-islem",
      "/urunler",
      "/urunler/yeni",
      "/urunler/ice-aktar",
      "/urunler/kategoriler",
      `/urunler/${product}`,
      `/urunler/${product}/ozet`,
      "/hareketler",
      "/sayim",
      "/siparisler",
      "/siparisler/yeni",
      `/siparisler/${order}`,
      "/tedarikciler",
      "/tedarikciler/yeni",
      `/tedarikciler/${supplier}`,
      "/faturalar",
      "/faturalar/yeni",
      `/faturalar/${invoice}`,
      "/analiz",
      "/raporlar",
      "/ayarlar",
      "/yardim",
    ];
    const apis = [
      `/api/arama?ara=${SECRET}`,
      "/api/erisim",
      "/api/rapor/urunler",
      "/api/rapor/hareketler",
      "/api/rapor/analiz",
      "/api/rapor/degerleme",
    ];

    await check("the list of pages is complete", async () => {
      const files = await readdir("src/app/(protected)", { recursive: true });
      const pages = files.filter((file) => file.endsWith("page.tsx"));
      assert.equal(paths.length, pages.length, pages.join());
      const routes = (await readdir("src/app/api", { recursive: true })).filter(
        (file) => file.endsWith("route.ts"),
      );
      assert.equal(routes.length, 3);
    });

    /** Nothing stored may come back, whatever shape the answer has. */
    async function refusedEverywhere(headers, name) {
      await unchanged(async () => {
        for (const path of [...paths, ...apis])
          for (const kind of [
            {},
            // The two ways in which the browser asks for a part of a page.
            { RSC: "1" },
            { RSC: "1", "Next-Router-Prefetch": "1" },
          ]) {
            const options = { headers: { ...headers, ...kind } };
            let answer = await send(path, options);
            // Next.js first sends such a request to an address with its own
            // checksum; the real answer is there.
            const target = answer.headers.get("location") ?? "";
            if (/[?&]_rsc(=|$)/.test(target))
              answer = await send(
                target.replace(origin, "").replace(/^(?!\/)/, "/"),
                options,
              );
            const where = `${name} ${path} ${JSON.stringify(kind)} ${answer.status}`;
            assert.ok(!answer.text.includes(SECRET), `leak: ${where}`);
            assert.ok(!INTERNAL.test(answer.text), `internals: ${where}`);
            if (path.startsWith("/api/"))
              assert.ok([401, 403].includes(answer.status), where);
          }
      }, name);
    }
    await check("without a session no page or API shows anything", () =>
      refusedEverywhere({}, "anonymous"),
    );
    await check(
      "forged, altered and expired sessions are refused",
      async () => {
        const [name, value] = cookie.split("; ")[0].split("=");
        const [token, signature] = decodeURIComponent(value).split(".");
        const bad = [
          `${token}.`,
          token,
          `${token}.${"A".repeat(signature.length)}`,
          `${"x".repeat(token.length)}.${signature}`,
          "null",
          "' or 1=1 --",
        ];
        for (const text of bad)
          await refusedEverywhere(
            { Cookie: `${name}=${encodeURIComponent(text)}` },
            `cookie ${bad.indexOf(text)}`,
          );
        await admin.query(
          `update stockmind_auth.session set "expiresAt" = now() - interval '1 second' where token = $1`,
          [token],
        );
        await refusedEverywhere({ Cookie: cookie }, "expired");
        // The app even deleted the expired session, so a new one is needed.
        const left = await admin.query(
          "select 1 from stockmind_auth.session where token = $1",
          [token],
        );
        assert.equal(left.rowCount, 0);
        await logIn(page, account);
        cookie = await cookieOf(page);
      },
    );
    const signIn = async ({ email, password }) => {
      await test.clearLimits();
      const { headers } = await test.provision.api.signInEmail({
        body: { email, password },
        asResponse: true,
      });
      return headers.getSetCookie()[0].split(";")[0];
    };
    // Signing out is an action too. After it the same cookie would test only
    // what a visitor without a session can do, so a new one is taken.
    const renewed = async (who, value) => {
      const token = decodeURIComponent(value).split("=")[1].split(".")[0];
      const alive = await one(
        "select 1 as yes from stockmind_auth.session where token = $1",
        [token],
      );
      return alive ? value : signIn(who);
    };
    let outsiderCookie = await signIn(outsider);
    await check("a real session without permission sees nothing", () =>
      refusedEverywhere({ Cookie: outsiderCookie }, "outsider"),
    );

    const manifest = JSON.parse(
      await readFile(".next/server/server-reference-manifest.json", "utf8"),
    );
    const actions = Object.entries(manifest.node).map(
      ([action, { workers }]) => ({
        action,
        // Any page that carries the action accepts it.
        path:
          Object.keys(workers)
            .map((file) =>
              file
                .replace(/^app/, "")
                .replace("/(protected)", "")
                .replace(/\/page$/, "")
                .replace("/faturalar/[id]", `/faturalar/${invoice}`)
                .replace("/siparisler/[id]", `/siparisler/${order}`)
                .replace("/tedarikciler/[id]", `/tedarikciler/${supplier}`)
                .replace("/urunler/[id]", `/urunler/${product}`),
            )
            .find((path) => path !== "/giris") || "/",
      }),
    );
    const junk = [
      "[]",
      "[null]",
      "[{}]",
      "[[],{}]",
      `[{"requestId":"${randomUUID()}","type":"in","lines":[{"productId":"${product}","quantity":"5"}],"reason":""}]`,
      `[{"__proto__":{"isAdmin":true},"constructor":{"prototype":{"ok":true}}}]`,
      '["$F1"]',
      '["$@1"]',
      "{",
      "",
    ];
    await check(
      `all ${actions.length} server actions refuse everyone else`,
      async () => {
        assert.ok(actions.length >= 20, String(actions.length));
        for (const who of ["anonymous", "outsider"])
          await unchanged(async () => {
            for (const saved of actions)
              for (const body of junk) {
                if (who === "outsider")
                  outsiderCookie = await renewed(outsider, outsiderCookie);
                const answer = await callAction(saved, body, {
                  Cookie: who === "outsider" ? outsiderCookie : "",
                });
                assert.ok(!answer.text.includes(SECRET), saved.path);
                assert.ok(!INTERNAL.test(answer.text), saved.path);
              }
          }, who);
      },
    );
    await check("the captured save fails without its session", async () => {
      const other = receipt.body.replace(
        /"requestId":"[^"]+"/,
        `"requestId":"${randomUUID()}"`,
      );
      assert.notEqual(other, receipt.body);
      for (const headers of [{ Cookie: "" }, { Cookie: outsiderCookie }])
        await unchanged(() => callAction(receipt, other, headers), "replay");
      // The very same request works with the session, so the test is not blind.
      await callAction(receipt, other);
      assert.equal(await stock(), 2);
    });
    await check("another website cannot send a save", async () => {
      const other = receipt.body.replace(
        /"requestId":"[^"]+"/,
        `"requestId":"${randomUUID()}"`,
      );
      for (const headers of [
        { Origin: "https://kotu.example" },
        { Origin: "null" },
        { Origin: `${origin}.kotu.example` },
        { Origin: "http://127.0.0.1:3999" },
        {
          Origin: "https://kotu.example",
          "X-Forwarded-Host": "127.0.0.1:3100",
        },
      ]) {
        const answer = await unchanged(
          () => callAction(receipt, other, headers),
          JSON.stringify(headers),
        );
        assert.ok(answer.status >= 400, `${answer.status}`);
      }
      const jar = await page.context().cookies();
      const session = jar.find(({ name }) => name.includes("session"));
      assert.equal(session.httpOnly, true);
      assert.equal(session.sameSite, "Lax");
      assert.equal(await page.evaluate(() => document.cookie), "");
      assert.equal(
        await page.evaluate(() => localStorage.length + sessionStorage.length),
        0,
      );
    });

    const lines = (value) =>
      JSON.stringify([
        {
          type: "in",
          reason: "",
          requestId: randomUUID(),
          lines: value,
        },
      ]);
    await check("tampered quantities and lists change nothing", async () => {
      const id = product;
      const attacks = [
        ...[
          "-5",
          "0",
          "1.5",
          "1e3",
          "NaN",
          "Infinity",
          "99999999999999999999",
          "٣",
          "1; drop table products",
          5,
          null,
          true,
          ["1"],
          { $gt: 0 },
        ].map((quantity) => [{ productId: id, quantity }]),
        [
          { productId: id, quantity: "1" },
          { productId: id.toUpperCase(), quantity: "1" },
        ],
        [{ productId: randomUUID(), quantity: "1" }],
        [{ productId: "' or true --", quantity: "1" }],
        Array.from({ length: 201 }, () => ({
          productId: randomUUID(),
          quantity: "1",
        })),
        "x",
        {},
      ];
      await unchanged(async () => {
        for (const attack of attacks) {
          const answer = await callAction(receipt, lines(attack));
          assert.equal(answer.status, 200);
          assert.ok(answer.text.includes('"ok":false'), JSON.stringify(attack));
          assert.ok(!INTERNAL.test(answer.text), answer.text.slice(0, 300));
        }
        for (const body of junk.filter((text) => !text.includes('"type":"in"')))
          await callAction(receipt, body);
      }, "tampered");
    });
    await check(
      "junk to every action as administrator tells nothing",
      async () => {
        let own = cookie;
        await unchanged(async () => {
          for (const saved of actions)
            for (const body of junk.filter(
              (text) => !text.includes('"type":"in"'),
            )) {
              own = await renewed(account, own);
              const answer = await callAction(saved, body, { Cookie: own });
              assert.ok(
                !INTERNAL.test(answer.text),
                `${saved.path} ${body}: ${answer.text.slice(0, 300)}`,
              );
            }
        }, "junk as administrator");
      },
    );
    // Signing out was among those actions.
    await logIn(page, account);
    const session = await cookieOf(page);

    await check("the same save sent 20 times counts once", async () => {
      const before = await stock();
      const body = lines([{ productId: product, quantity: "8" }]);
      const answers = await Promise.all(
        Array.from({ length: 20 }, () =>
          callAction(receipt, body, { Cookie: session }),
        ),
      );
      assert.ok(answers.every(({ text }) => text.includes('"ok":true')));
      assert.equal(await stock(), before + 8);
    });
    await check("30 sales at once cannot sell what is not there", async () => {
      assert.equal(await stock(), 10);
      const answers = await Promise.all(
        Array.from({ length: 30 }, () =>
          callAction(
            receipt,
            lines([{ productId: product, quantity: "1" }]).replace(
              '"type":"in"',
              '"type":"out"',
            ),
            { Cookie: session },
          ),
        ),
      );
      assert.equal(
        answers.filter(({ text }) => text.includes('"ok":true')).length,
        10,
      );
      assert.equal(await stock(), 0);
    });

    await check("SQL in every search and filter stays text", async () => {
      const attacks = [
        "' or '1'='1",
        "'; drop table public.products; --",
        `" or ""="`,
        "\\'; select pg_sleep(5); --",
        "%' union select token from stockmind_auth.session --",
        "$1",
        "\u0000",
        "%00",
      ];
      const { rows: tokens } = await admin.query(
        "select token from stockmind_auth.session",
      );
      assert.ok(tokens.length > 0);
      await unchanged(async () => {
        for (const text of attacks) {
          const value = encodeURIComponent(text);
          for (const path of [
            `/urunler?ara=${value}&kategori=${value}&stok=${value}`,
            `/hareketler?gecmisUrun=${value}&tur=${value}&ilk=${value}&sayfa=${value}`,
            `/analiz?ara=${value}&sonuc=${value}`,
            `/siparisler?durum=${value}&sayfa=${value}`,
            `/siparisler/yeni?tedarikci=${value}&urun=${value}`,
            `/hizli-islem?islem=${value}&urun=${value}`,
            `/urunler/${value}`,
            `/siparisler/${value}`,
            `/faturalar?tur=${value}&sayfa=${value}`,
            `/faturalar/${value}`,
            `/tedarikciler/${value}`,
            `/api/arama?ara=${value}`,
            `/api/rapor/urunler?ara=${value}`,
            `/api/rapor/${value}`,
          ]) {
            const started = Date.now();
            const answer = await send(path, { headers: { Cookie: session } });
            assert.ok(answer.status < 500, `${answer.status} ${path}`);
            assert.ok(Date.now() - started < 4000, `slow: ${path}`);
            for (const { token } of tokens)
              assert.ok(!answer.text.includes(token), `token: ${path}`);
            if (path.startsWith("/api/arama"))
              assert.ok(!answer.text.includes(SECRET), path);
          }
        }
      }, "sql");
    });

    await check("stored HTML and scripts never run on any page", async () => {
      for (const path of paths) {
        await page.goto(`${origin}${path}`);
        await page.waitForLoadState("networkidle");
        const found = await page.evaluate(() => ({
          ran: window.__xss === 1,
          tags: document.querySelectorAll("main img, main b, aside img").length,
        }));
        assert.deepEqual(found, { ran: false, tags: 0 }, path);
      }
      await page.keyboard.press("Control+k");
      await page.keyboard.type(SECRET);
      await expect(page.getByRole("dialog")).toContainText("onerror");
      assert.equal(await page.evaluate(() => window.__xss), undefined);
      // Even if a script got into the page, the policy would stop it.
      const ran = await page.evaluate(async () => {
        const script = document.createElement("div");
        script.innerHTML = `<img src="data:," onerror="window.__late=1">`;
        document.body.append(script);
        await new Promise((done) => setTimeout(done, 300));
        return window.__late === 1;
      });
      assert.equal(ran, false);
      // That refusal is expected and is reported as an error of the page.
      test.errors.length = 0;
    });
    await check("formulas in the valuation report are text", async () => {
      const { text } = await send("/api/rapor/degerleme", {
        headers: { Cookie: session },
      });
      assert.ok(text.includes(`"'=HYPERLINK(""http://x"")"`));
    });

    await check("security headers on every kind of answer", async () => {
      const nonces = new Set();
      for (const path of [
        ...paths,
        "/giris",
        "/olmayan-sayfa",
        "/api/erisim",
        "/icon.svg",
      ]) {
        const { headers } = await send(path, { headers: { Cookie: session } });
        assert.equal(headers.get("x-content-type-options"), "nosniff", path);
        assert.equal(headers.get("x-frame-options"), "DENY", path);
        assert.equal(headers.get("referrer-policy"), "same-origin", path);
        assert.equal(headers.get("x-powered-by"), null, path);
        assert.equal(headers.get("access-control-allow-origin"), null, path);
        if (path === "/icon.svg") continue;
        assert.match(headers.get("cache-control"), /no-store/, path);
        const policy = headers.get("content-security-policy");
        assert.match(policy, /frame-ancestors 'none'/, path);
        assert.match(
          policy,
          /script-src 'self' 'nonce-[^']+' 'strict-dynamic';/,
        );
        assert.doesNotMatch(policy, /unsafe-eval/, path);
        nonces.add(/nonce-([^']+)/.exec(policy)[1]);
      }
      assert.equal(nonces.size, paths.length + 3);
    });
    await check("another website cannot show the app in a frame", async () => {
      const server = createServer((_request, response) => {
        response.setHeader("Content-Type", "text/html");
        response.end(`<iframe src="${origin}/urunler"></iframe>`);
      });
      await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
      const context = await browser.newContext();
      await context.addCookies(await page.context().cookies());
      const frame = await context.newPage();
      await frame.goto(`http://127.0.0.1:${server.address().port}/`);
      await frame.waitForTimeout(1000);
      const inner = frame.frames()[1];
      assert.ok(!(await inner.content()).includes(SECRET));
      await context.close();
      server.close();
    });

    await check("no address leads to another website", async () => {
      for (const path of [
        "//kotu.example",
        "/\\kotu.example",
        "/%2f%2fkotu.example",
        "/giris?durum=https://kotu.example",
        "/giris?next=//kotu.example",
        "/tedarikciler?sonuc=https://kotu.example",
      ]) {
        const answer = await send(path, { headers: { Cookie: session } });
        const target = answer.headers.get("location");
        if (target) assert.equal(new URL(target, origin).origin, origin, path);
      }
      const { text } = await send("/giris?durum=%3Cscript%3Ekotu", {});
      assert.ok(!text.includes("<script>kotu"));
    });
    await check("no secret file, source or library endpoint", async () => {
      for (const path of [
        "/.env",
        "/.env.local",
        "/.git/config",
        "/package.json",
        "/runtime.json",
        "/..%2f..%2fpackage.json",
        "/_next/..%2f..%2fpackage.json",
        "/_next/static/..%2f..%2fserver/server-reference-manifest.json",
        "/server/server-reference-manifest.json",
        "/api/auth/session",
        "/api/auth/get-session",
        "/api/auth/sign-up/email",
        "/api/auth/list-sessions",
      ])
        for (const method of ["GET", "POST"]) {
          const answer = await send(path, {
            method,
            headers: { Cookie: session, Origin: origin },
          });
          assert.ok(answer.status >= 400, `${method} ${path} ${answer.status}`);
          assert.ok(!answer.text.includes('"dependencies"'), path);
        }
      // The files that every visitor downloads.
      const secrets = [
        config.secret,
        config.app.password,
        config.auth.password,
      ];
      const files = await readdir(".next/static", {
        recursive: true,
        withFileTypes: true,
      });
      let read = 0;
      for (const file of files.filter((item) => item.isFile())) {
        assert.ok(!file.name.endsWith(".map"), file.name);
        if (!/\.(js|css)$/.test(file.name)) continue;
        const text = await readFile(join(file.parentPath, file.name), "utf8");
        read += 1;
        for (const secret of secrets) assert.ok(!text.includes(secret));
        assert.doesNotMatch(
          text,
          /stockmind_auth|record_stock_movement|set_config\(/,
          file.name,
        );
      }
      assert.ok(read > 5);
    });
    await check("unusual requests are refused without details", async () => {
      await unchanged(async () => {
        for (const [path, options] of [
          ["/", { method: "DELETE" }],
          ["/urunler", { method: "PUT", body: "x" }],
          ["/urunler", { method: "POST", body: "x" }],
          ["/api/rapor/urunler", { method: "POST" }],
          ["/api/arama", { method: "DELETE" }],
          ["/api/arama", {}],
          [`/api/arama?ara=${"a".repeat(5000)}`, {}],
        ]) {
          const answer = await send(path, {
            ...options,
            headers: { Cookie: session, Origin: origin },
          });
          assert.ok(!INTERNAL.test(answer.text), path);
        }
        // Three megabytes; the server stops reading at one.
        const answer = await callAction(
          receipt,
          JSON.stringify(["x".repeat(3_000_000)]),
          { Cookie: session },
        ).catch(() => ({ status: 413 }));
        assert.ok(answer.status >= 400, String(answer.status));
      }, "unusual");
      assert.equal((await send("/giris")).status, 200);
    });

    await check("the database refuses what the app never does", async () => {
      const { token } = await one(
        'select token from stockmind_auth.session where "userId" = $1',
        [account.id],
      );
      const { token: foreign } = await one(
        'select token from stockmind_auth.session where "userId" = $1',
        [outsider.id],
      );
      const asApp = async (key, sql) => {
        const client = await app.connect();
        try {
          await client.query("begin");
          await client.query(
            "select set_config('stockmind.session_token', $1, true)",
            [key],
          );
          const result = await client.query(sql);
          await client.query("commit");
          return result;
        } catch (error) {
          await client.query("rollback");
          return { code: error.code };
        } finally {
          client.release();
        }
      };
      const line = (quantity) =>
        `'[{"productId":"${product}","quantity":${quantity},"unitPrice":1,"vatRate":20,"expected":0,"counted":${quantity}}]'::jsonb`;
      const calls = [
        `select * from public.record_stock_batch(gen_random_uuid(), 'in', ${line(1)})`,
        `select * from public.record_stock_count(gen_random_uuid(), ${line(1)}, 'x')`,
        `select public.save_purchase_order('${order}', '${supplier}', null, null, ${line(1)}, 1, false)`,
        `select public.set_purchase_order_status('${order}', 'ordered')`,
        `select * from public.receive_purchase_order(gen_random_uuid(), '${order}', ${line(1)})`,
        `select public.save_invoice(gen_random_uuid(), 'sale', 'X', 'X', '2026-01-05', null, true, ${line(1)})`,
        `select public.cancel_invoice('${invoice}')`,
      ];
      await unchanged(async () => {
        // No session, and a session without permission.
        for (const key of ["", "yanlis", foreign]) {
          for (const sql of calls)
            assert.equal((await asApp(key, sql)).code, "42501", sql);
          for (const table of tables) {
            const result = await asApp(key, `select * from public.${table}`);
            assert.ok(result.code === "42501" || result.rowCount === 0, table);
          }
          for (const sql of [
            "update public.business_settings set name = 'x'",
            "delete from public.suppliers",
            "update public.products set purchase_price = 1",
          ])
            assert.ok(!(await asApp(key, sql)).rowCount, sql);
        }
        // With the administrator's own session, past the app.
        for (const sql of [
          "update public.products set current_stock = 999",
          "update public.products set tracking_started_at = now()",
          "delete from public.products",
          "delete from public.stock_movements",
          "update public.stock_movements set quantity = 1",
          "truncate public.stock_movements",
          `insert into public.stock_movements (request_id, product_id, created_by, movement_type, quantity) values (gen_random_uuid(), '${product}', '${account.id}', 'in', 5)`,
          "select * from public.stock_batches",
          "delete from public.stock_batches",
          "update public.purchase_orders set status = 'received'",
          "update public.purchase_order_lines set received_quantity = 3",
          "delete from public.purchase_orders",
          "update public.invoices set number = 'x'",
          "delete from public.invoices",
          "update public.invoice_lines set unit_price = 1",
          "insert into public.business_settings (id) values (true)",
          "delete from public.business_settings",
          "insert into public.allowed_users (user_id) values (gen_random_uuid())",
          "update public.allowed_users set is_active = false",
          "select * from stockmind_auth.session",
          "select * from stockmind_auth.account",
          "select * from auth.users",
          `select public.claim_stock_batch(gen_random_uuid(), 'count', '{}')`,
          `select public.record_batch_line(gen_random_uuid(), '${product}', 'in', 5, null)`,
          "alter table public.products disable row level security",
          "create table public.kotu (id integer)",
          "create temporary table kotu (id integer)",
          "create domain pg_temp.uuid as text",
          "set role postgres",
          "set session_replication_role = replica",
          "select pg_read_file('postgresql.conf')",
          "copy public.products to program 'cmd'",
        ])
          assert.ok((await asApp(token, sql)).code, sql);
        for (const quantity of [-5, 0, 1.5, '"NaN"', '"Infinity"', 1e12])
          for (const sql of [
            `select * from public.record_stock_batch(gen_random_uuid(), 'in', ${line(quantity)})`,
            `select public.save_purchase_order(gen_random_uuid(), '${supplier}', null, null, ${line(quantity)}, 0, false)`,
            `select public.save_invoice(gen_random_uuid(), 'purchase', 'X', 'X', '2026-01-05', null, true, ${line(quantity)})`,
          ])
            assert.ok((await asApp(token, sql)).code, `${quantity} ${sql}`);
        assert.ok(
          (await asApp(token, calls[0].replace("'in'", "'opening'"))).code,
        );
        // Receiving a draft, then more than was ordered.
        assert.equal((await asApp(token, calls[4])).code, "23514");
      }, "direct SQL");
      await asApp(token, calls[3]);
      await unchanged(async () => {
        for (const quantity of [-1, 0, 0.5, 4])
          assert.ok(
            (
              await asApp(
                token,
                `select * from public.receive_purchase_order(gen_random_uuid(), '${order}', ${line(quantity)})`,
              )
            ).code,
            String(quantity),
          );
      }, "receipt");
    });

    await check("guessing passwords is stopped after five tries", async () => {
      await test.clearLimits();
      const guess = await openPage();
      await guess.goto(`${origin}/giris`);
      const attempt = async (password) => {
        await guess.getByLabel("E-posta adresi").fill(account.email);
        await guess.getByLabel("Şifre", { exact: true }).fill(password);
        const answered = guess.waitForResponse(
          (response) => response.request().method() === "POST",
        );
        await guess.getByRole("button", { name: "Giriş yap" }).click();
        await (await answered).finished();
        await expect(
          guess.getByRole("button", { name: "Giriş yap" }),
        ).toBeEnabled();
      };
      for (let index = 0; index < 5; index += 1)
        await attempt(`yanlis-sifre-${index}`);
      // Now even the right one has to wait.
      await attempt(account.password);
      await expect(guess.locator("#auth-message")).toContainText("Çok fazla");
      await guess.context().close();

      await test.clearLimits();
      await page.goto(`${origin}/ayarlar`);
      for (let index = 0; index < 6; index += 1) {
        await page.getByLabel("Şimdiki şifre").fill(`yanlis-sifre-${index}`);
        await page
          .getByLabel("Yeni şifre", { exact: true })
          .fill("yeni-uzun-sifre-9");
        await page.getByLabel("Yeni şifre, tekrar").fill("yeni-uzun-sifre-9");
        const answered = page.waitForResponse(
          (response) => response.request().method() === "POST",
        );
        await page.getByRole("button", { name: "Şifreyi değiştir" }).click();
        await (await answered).finished();
      }
      await expect(page.locator("#sifre-sonuc")).toContainText("Çok fazla");
      const { password } = await one(
        'select password from stockmind_auth.account where "userId" = $1',
        [account.id],
      );
      assert.ok(!password.includes(account.password) && password.length > 80);
    });
    await check("a stolen cookie is useless after signing out", async () => {
      await page.getByRole("button", { name: "Çıkış yap" }).click();
      await expect(page).toHaveURL(/\/giris/);
      await refusedEverywhere({ Cookie: session }, "after signing out");
    });
    await check(
      "the app still works and no browser error appeared",
      async () => {
        await logIn(page, account);
        await expect(page.locator("main h1")).toHaveText("Kontrol paneli");
        assert.deepEqual(test.errors, []);
        assert.deepEqual([...test.external], []);
      },
    );
    await app.end();
  },
);
