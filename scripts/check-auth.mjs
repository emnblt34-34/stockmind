import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { Pool } from "pg";
import { authOptions } from "../src/lib/local/auth-options.ts";
import { localConfig, localTarget } from "../src/lib/local/config.ts";
import { adminPool, createIdentity, provisioner } from "./lib/local-admin.mjs";

// Real loopback Next/PostgreSQL acceptance. Requires empty identity/business data.
// Credentials, cookies, traces and account IDs are never written to evidence.
assert.equal(
  localTarget().name,
  "test",
  "Acceptance checks run only in the separate Test environment.",
);
const config = localConfig();
const admin = await adminPool();
const app = new Pool({ ...config.database, ...config.app, max: 1 });
const authPool = new Pool({
  ...config.database,
  ...config.auth,
  options: "-c search_path=stockmind_auth",
});
const runtimeAuth = betterAuth(authOptions(config, authPool));
const output = "test-results/faz-4";
await mkdir(output, { recursive: true });
const checks = [];
let browser;
let stopped = false;
let fixturesStarted = false;
const identities = [];
const category = randomUUID();
const product = randomUUID();
const password = randomBytes(30).toString("base64url");
const email = `admin-${randomUUID()}@example.invalid`;
const outsiderEmail = `outsider-${randomUUID()}@example.invalid`;
let currentCheck = "preflight";
let failure;

async function check(name, run) {
  currentCheck = name;
  await run();
  checks.push({ name, result: "PASS" });
  console.log(`PASS ${name}`);
}

function databaseAction(action) {
  const result = spawnSync(
    "powershell.exe",
    [
      "-NoProfile",
      "-File",
      "scripts/local-db.ps1",
      "-Action",
      action,
      "-Environment",
      "Test",
    ],
    // Started postgres would inherit and hold open a stdout pipe.
    { stdio: "ignore", timeout: 30000, windowsHide: true },
  );
  assert.equal(result.status, 0, `Database ${action} failed.`);
}

async function login(page, address = email, secret = password) {
  await page.goto(`${config.origin}/giris`);
  await page.getByLabel("E-posta adresi").fill(address);
  await page.getByLabel("Şifre", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Giriş yap", exact: true }).click();
}

async function dbRead(token, expected) {
  const client = await app.connect();
  try {
    await client.query("begin");
    await client.query(
      "select set_config('stockmind.session_token', $1, true)",
      [token],
    );
    assert.equal(
      (await client.query("select public.is_allowed_admin() as allowed"))
        .rows[0].allowed,
      expected,
    );
    assert.equal(
      (
        await client.query("select id from public.products where id = $1", [
          product,
        ])
      ).rowCount,
      expected ? 1 : 0,
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

async function deniedSql(pool, sql, params = []) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    let code;
    try {
      await client.query(sql, params);
    } catch (error) {
      code = error.code;
    }
    assert.equal(code, "42501", "Expected PostgreSQL insufficient_privilege.");
  } finally {
    await client.query("rollback");
    client.release();
  }
}

try {
  await check(
    "empty local test environment and real PostgreSQL 17.12",
    async () => {
      const { rows } = await admin.query(`select
      (select count(*) from public.allowed_users) + (select count(*) from public.categories) +
      (select count(*) from public.products) + (select count(*) from public.stock_movements) +
      (select count(*) from auth.users) + (select count(*) from stockmind_auth."user") as count`);
      assert.equal(
        Number(rows[0].count),
        0,
        "Use an empty local development database; existing data is preserved.",
      );
      assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, undefined);
      assert.equal(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, undefined);
      fixturesStarted = true;
    },
  );
  await check("Better Auth schema matches installed library", async () => {
    const plan = await getMigrations(authOptions(config, authPool));
    assert.equal(plan.toBeCreated.length, 0);
    assert.equal(plan.toBeAdded.length, 0);
    assert.equal(plan.toBeAddedIndexes.length, 0);
    assert.equal(plan.unsafeChanges.length, 0);
    assert.equal(plan.schemaProblems.length, 0);
  });
  await check("two restricted roles and business RLS", async () => {
    const { rows } =
      await admin.query(`select rolname, rolsuper, rolbypassrls, rolcreatedb, rolcreaterole
      from pg_roles where rolname in ('stockmind_app', 'stockmind_auth')`);
    assert.equal(rows.length, 2);
    for (const row of rows)
      for (const key of [
        "rolsuper",
        "rolbypassrls",
        "rolcreatedb",
        "rolcreaterole",
      ])
        assert.equal(row[key], false);
    const tables =
      await admin.query(`select relrowsecurity, pg_get_userbyid(relowner) as owner
      from pg_class where oid in ('public.allowed_users'::regclass, 'public.categories'::regclass,
        'public.products'::regclass, 'public.stock_movements'::regclass)`);
    assert.equal(tables.rowCount, 4);
    for (const row of tables.rows) {
      assert.equal(row.relrowsecurity, true);
      assert.ok(!["stockmind_app", "stockmind_auth"].includes(row.owner));
    }
  });
  const provision = provisioner(config, admin);
  currentCheck = "provision temporary identities with library";
  identities.push(
    await createIdentity(provision, admin, { email, password, allowed: true }),
  );
  identities.push(
    await createIdentity(provision, admin, {
      email: outsiderEmail,
      password,
      allowed: false,
    }),
  );
  await check(
    "duplicate identity provisioning preserves existing accounts",
    async () => {
      await assert.rejects(
        createIdentity(provision, admin, {
          email: outsiderEmail,
          password,
          allowed: true,
        }),
        { code: "ERR_ASSERTION" },
      );
      assert.equal(
        (await admin.query('select id from stockmind_auth."user"')).rowCount,
        2,
      );
      assert.equal(
        (
          await admin.query(
            "select user_id from public.allowed_users where is_active",
          )
        ).rowCount,
        1,
      );
    },
  );
  await admin.query("insert into public.categories(id, name) values ($1, $2)", [
    category,
    `D4-${category}`,
  ]);
  await admin.query(
    "insert into public.products(id, category_id, sku, name) values ($1, $2, $3, 'D4 sentetik ürün')",
    [product, category, `D4-${product.toUpperCase()}`],
  );
  await check("only one active administrator is possible", async () => {
    await assert.rejects(
      admin.query("insert into public.allowed_users(user_id) values ($1)", [
        identities[1],
      ]),
      { code: "23505" },
    );
  });
  await check("public signup disabled in authentication provider", async () => {
    await assert.rejects(
      runtimeAuth.api.signUpEmail({
        body: { name: "Test", email: "registration@example.invalid", password },
      }),
    );
    assert.equal(
      (await admin.query('select id from stockmind_auth."user"')).rowCount,
      2,
    );
  });
  browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || "msedge",
  });
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  const external = new Set();
  page.on("pageerror", () => errors.push("browser pageerror"));
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (
      ["http:", "https:"].includes(url.protocol) &&
      url.origin !== config.origin
    )
      external.add(url.origin);
  });
  await check(
    "T02 anonymous protected routes and direct read/write",
    async () => {
      for (const path of ["/", "/urunler", "/hareketler", "/analiz"]) {
        await page.goto(`${config.origin}${path}`);
        await expect(page).toHaveURL(/\/giris/);
      }
      assert.equal(
        (await context.request.get(`${config.origin}/api/erisim`)).status(),
        401,
      );
      assert.equal(
        (
          await context.request.post(`${config.origin}/api/erisim`, {
            data: {},
          })
        ).status(),
        401,
      );
      assert.equal(
        (
          await context.request.post(
            `${config.origin}/api/auth/sign-up/email`,
            { data: {} },
          )
        ).status(),
        404,
      );
    },
  );
  await check("login layout 1440 768 390 320 pixels and keyboard", async () => {
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${config.origin}/giris`);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await expect(
        page.getByRole("heading", { name: "Hoş geldiniz" }),
      ).toBeVisible();
      await page.getByLabel("E-posta adresi").focus();
      await page.keyboard.press("Tab");
      await expect(page.getByLabel("Şifre", { exact: true })).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(
        page.getByRole("button", { name: "Şifreyi göster" }),
      ).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByLabel("Şifre", { exact: true })).toHaveAttribute(
        "type",
        "text",
      );
      await page.keyboard.press("Enter");
      if (width === 1440 || width === 320)
        await page.screenshot({
          path: `${output}/giris-${width}.png`,
          fullPage: true,
        });
    }
  });
  await check("wrong password gives Turkish error and no session", async () => {
    await login(page, email, randomBytes(20).toString("hex"));
    await expect(page.getByRole("status")).toContainText("Giriş yapılamadı");
    await expect(page.getByRole("status")).toBeFocused();
    assert.equal(
      (await context.request.get(`${config.origin}/api/erisim`)).status(),
      401,
    );
  });
  await check(
    "T01 actual browser login and real authorized DB read",
    async () => {
      await login(page);
      await expect(page).toHaveURL(`${config.origin}/`);
      await expect(
        page.getByRole("heading", { name: "Kontrol paneli" }),
      ).toBeVisible();
      const response = await context.request.get(`${config.origin}/api/erisim`);
      assert.equal(response.status(), 200);
      assert.deepEqual(await response.json(), {
        authorized: true,
        counts: { products: 1 },
      });
      assert.match(response.headers()["cache-control"], /no-store/);
      assert.equal(
        (
          await context.request.post(`${config.origin}/api/erisim`, {
            data: {},
          })
        ).status(),
        405,
      );
    },
  );
  const initialCookies = await context.cookies();
  await check(
    "HttpOnly SameSite cookie and absolute eight hour lifetime",
    async () => {
      const cookie = initialCookies.find(
        (item) => item.name === "stockmind.session_token",
      );
      assert.ok(cookie);
      assert.equal(cookie.httpOnly, true);
      assert.equal(cookie.sameSite, "Lax");
      assert.equal(cookie.secure, false); // Explicit loopback HTTP scope only.
      assert.ok(cookie.expires > Date.now() / 1000 + 7.9 * 60 * 60);
      assert.ok(cookie.expires <= Date.now() / 1000 + 8 * 60 * 60 + 5);
      assert.ok(
        !(await page.evaluate(() => document.cookie)).includes(
          "stockmind.session_token",
        ),
      );
    },
  );
  const initialSession = await admin.query(
    'select token from stockmind_auth.session where "userId" = $1',
    [identities[0]],
  );
  const adminToken = initialSession.rows[0].token;
  const outsider = await provision.api.signInEmail({
    body: { email: outsiderEmail, password },
  });
  await check(
    "real DB RLS: allowed reads one fixture, unauthorized and empty read zero",
    async () => {
      await dbRead(adminToken, true);
      await dbRead(outsider.token, false);
      await dbRead("", false);
    },
  );
  await check(
    "pool reuse clears identity after commit and rollback",
    async () => {
      await dbRead(adminToken, true);
      const first = await app.query(
        "select pg_backend_pid() as pid, public.is_allowed_admin() as allowed",
      );
      assert.equal(first.rows[0].allowed, false);
      const client = await app.connect();
      try {
        await client.query("begin");
        await client.query(
          "select set_config('stockmind.session_token', $1, true)",
          [adminToken],
        );
        await client.query("rollback");
      } finally {
        client.release();
      }
      const next = await app.query(
        "select pg_backend_pid() as pid, public.is_allowed_admin() as allowed",
      );
      assert.equal(next.rows[0].pid, first.rows[0].pid);
      assert.equal(next.rows[0].allowed, false);
    },
  );
  await check(
    "DB denies business writes and allowlist/session access",
    async () => {
      // D5 opens category writes to the permitted admin only: no session, no row.
      await deniedSql(app, "insert into public.categories(name) values ('x')");
      await deniedSql(app, "truncate public.categories");
      for (const sql of [
        "delete from public.categories",
        "update public.categories set name = 'x'",
      ])
        assert.equal((await app.query(sql)).rowCount, 0);
      for (const table of ["products", "stock_movements", "allowed_users"]) {
        for (const sql of [
          `delete from public.${table}`,
          `truncate public.${table}`,
          `insert into public.${table} default values`,
        ]) {
          await deniedSql(app, sql);
        }
      }
      await deniedSql(app, "update public.products set current_stock = 1");
      await deniedSql(app, "update public.allowed_users set is_active = true");
      await deniedSql(app, "select token from stockmind_auth.session");
      await deniedSql(app, "select * from auth.users");
      await deniedSql(app, "select * from public.allowed_users");
      await deniedSql(authPool, "select * from public.products");
      await deniedSql(
        authPool,
        'insert into stockmind_auth."user" default values',
      );
    },
  );
  await check(
    "T02 authenticated but unpermitted user denied in HTTP and DB",
    async () => {
      // Genuine provider-issued cookie for a provisioned test identity, not a fake session.
      const response = await provision.api.signInEmail({
        body: { email: outsiderEmail, password },
        asResponse: true,
      });
      const cookie = response.headers.getSetCookie()[0].split(";")[0];
      for (const method of ["get", "post"]) {
        const result = await context.request[method](
          `${config.origin}/api/erisim`,
          { headers: { cookie } },
        );
        assert.equal(result.status(), 403);
      }
      await dbRead(outsider.token, false);
    },
  );
  await check(
    "permission removal immediately revokes application and DB access",
    async () => {
      await admin.query(
        "update public.allowed_users set is_active = false where user_id = $1",
        [identities[0]],
      );
      assert.equal(
        (await context.request.get(`${config.origin}/api/erisim`)).status(),
        403,
      );
      assert.equal(
        (await context.request.post(`${config.origin}/api/erisim`)).status(),
        403,
      );
      await dbRead(adminToken, false);
      await page.reload();
      await expect(page).toHaveURL(/durum=yetki/);
      await admin.query(
        "update public.allowed_users set is_active = true where user_id = $1",
        [identities[0]],
      );
      await page.goto(`${config.origin}/`);
    },
  );
  await check(
    "T01 logout deletes DB session and rejects old cookie",
    async () => {
      await page
        .getByRole("button", { name: "Çıkış yap", exact: true })
        .click();
      await expect(page).toHaveURL(/durum=cikis/);
      await expect(page.getByRole("status")).toContainText(
        "Oturumunuz kapatıldı",
      );
      assert.equal(
        (
          await admin.query(
            "select id from stockmind_auth.session where token = $1",
            [adminToken],
          )
        ).rowCount,
        0,
      );
      const oldContext = await browser.newContext();
      await oldContext.addCookies(initialCookies);
      for (const method of ["get", "post"])
        assert.equal(
          (
            await oldContext.request[method](`${config.origin}/api/erisim`)
          ).status(),
          401,
        );
      await oldContext.close();
      await dbRead(adminToken, false);
      await page.goBack();
      await page.reload();
      await expect(page).toHaveURL(/\/giris/);
    },
  );
  await check("unpermitted login sends no session cookie", async () => {
    const noPermissionContext = await browser.newContext();
    const noPermissionPage = await noPermissionContext.newPage();
    await login(noPermissionPage, outsiderEmail);
    await expect(noPermissionPage.getByRole("status")).toContainText(
      "Erişim reddedildi",
    );
    assert.ok(
      !(await noPermissionContext.cookies()).some((cookie) =>
        cookie.name.includes("session_token"),
      ),
    );
    await noPermissionContext.close();
  });
  // Each subsequent scenario starts a new rate window without waiting a minute.
  await admin.query('delete from stockmind_auth."rateLimit"');
  await check(
    "expired session rejected by browser HTTP and PostgreSQL",
    async () => {
      await login(page);
      await expect(page).toHaveURL(`${config.origin}/`);
      const current = await admin.query(
        'update stockmind_auth.session set "expiresAt" = now() - interval \'1 second\' where "userId" = $1 returning token',
        [identities[0]],
      );
      await dbRead(current.rows[0].token, false);
      assert.equal(
        (await context.request.get(`${config.origin}/api/erisim`)).status(),
        401,
      );
      assert.equal(
        (await context.request.post(`${config.origin}/api/erisim`)).status(),
        401,
      );
      await page.reload();
      await expect(page).toHaveURL(/durum=oturum/);
      await expect(page.getByRole("status")).toContainText("süresi doldu");
    },
  );
  await check("explicit session revocation rejected immediately", async () => {
    await login(page);
    await expect(page).toHaveURL(`${config.origin}/`);
    await admin.query(
      'delete from stockmind_auth.session where "userId" = $1',
      [identities[0]],
    );
    assert.equal(
      (await context.request.get(`${config.origin}/api/erisim`)).status(),
      401,
    );
    await page.reload();
    await expect(page).toHaveURL(/durum=oturum/);
  });
  await check("protected layout has no overflow at four widths", async () => {
    await login(page);
    await expect(page).toHaveURL(`${config.origin}/`);
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 });
      for (const path of ["/", "/urunler", "/hareketler", "/analiz"]) {
        await page.goto(`${config.origin}${path}`);
        await expect(
          page.getByRole("button", { name: "Çıkış yap", exact: true }),
        ).toBeVisible();
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      }
    }
    await page.screenshot({
      path: `${output}/korunan-320.png`,
      fullPage: true,
    });
  });
  await check("DB unavailable fails closed and recovers", async () => {
    // Close idle test connections before stopping; Next must handle its own pool loss.
    admin.on("error", () => {});
    app.on("error", () => {});
    authPool.on("error", () => {});
    databaseAction("Stop");
    stopped = true;
    for (const method of ["get", "post"]) {
      assert.ok(
        [401, 503].includes(
          (
            await context.request[method](`${config.origin}/api/erisim`)
          ).status(),
        ),
      );
    }
    await page.goto(`${config.origin}/`);
    await expect(page).toHaveURL(/\/giris/);
    await login(page);
    await expect(page.getByRole("status")).toContainText(
      "hizmetine ulaşılamadı",
    );
    databaseAction("Start");
    stopped = false;
    await page.goto(`${config.origin}/`);
    await expect(page).toHaveURL(`${config.origin}/`);
    assert.equal(
      (await context.request.get(`${config.origin}/api/erisim`)).status(),
      200,
    );
  });
  await page.getByRole("button", { name: "Çıkış yap", exact: true }).click();
  await expect(page).toHaveURL(/durum=cikis/);
  await admin.query('delete from stockmind_auth."rateLimit"');
  await check(
    "login rate limit is enforced and pending form disables duplicate submission",
    async () => {
      await page.route("**/giris", async (route) => {
        if (route.request().method() === "POST")
          await new Promise((resolve) => setTimeout(resolve, 250));
        await route.continue();
      });
      for (let attempt = 0; attempt < 6; attempt++) {
        await page.goto(`${config.origin}/giris`);
        await page.getByLabel("E-posta adresi").fill(email);
        await page
          .getByLabel("Şifre", { exact: true })
          .fill(randomBytes(20).toString("hex"));
        await page
          .getByRole("button", { name: "Giriş yap", exact: true })
          .click();
        await expect(
          page.getByRole("button", { name: "Giriş yapılıyor…" }),
        ).toBeDisabled();
        await expect(page.getByRole("status")).toContainText(
          attempt === 5 ? "Çok fazla giriş" : "Giriş yapılamadı",
        );
      }
      await page.unroute("**/giris");
    },
  );
  await check("no browser exceptions or external service calls", async () => {
    assert.equal(errors.length, 0);
    assert.equal(external.size, 0);
  });
} catch (error) {
  // Avoid assertion dumps that might contain tokens or supplied credentials.
  failure = {
    check: currentCheck,
    error: error.code ?? error.name,
    providerCode: error.body?.code,
    status: error.status,
  };
  console.error(`FAIL ${currentCheck}: ${failure.error}`);
  if (failure.providerCode)
    console.error("Provider code:", failure.providerCode);
  process.exitCode = 1;
} finally {
  if (stopped) databaseAction("Start");
  if (fixturesStarted) {
    await admin.query("delete from public.products where id = $1", [product]);
    await admin.query("delete from public.categories where id = $1", [
      category,
    ]);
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
    const { rows } =
      await admin.query(`select (select count(*) from stockmind_auth."user") +
      (select count(*) from stockmind_auth.session) + (select count(*) from stockmind_auth.account) +
      (select count(*) from auth.users) + (select count(*) from public.allowed_users) +
      (select count(*) from public.categories) + (select count(*) from public.products) as count`);
    assert.equal(
      Number(rows[0].count),
      0,
      "Temporary fixtures were not removed.",
    );
    checks.push({
      name: "temporary fixtures and sessions removed",
      result: "PASS",
    });
  }
  const evidence = {
    checkedAt: new Date().toISOString(),
    scope: "local Next.js and real PostgreSQL only",
    node: process.version,
    browser: browser?.version(),
    database: `PostgreSQL 17.12 / separate Test cluster / loopback:${config.database.port}`,
    checks,
    failure: failure ?? null,
    permanentAdminCreated: false,
    notRun: ["Supabase Auth/remote DB", "T03-T27 complete application tests"],
  };
  await writeFile(
    `${output}/sonuclar.json`,
    `${JSON.stringify(evidence, null, 2)}\n`,
  );
  await browser?.close();
  await Promise.all([admin.end(), app.end(), authPool.end()]);
}
