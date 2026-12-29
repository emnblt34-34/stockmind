import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { localConfig, localTarget } from "../../src/lib/local/config.ts";
import { adminPool, createIdentity, provisioner } from "./local-admin.mjs";

/**
 * What the later acceptance suites share: the empty Test cluster, one
 * synthetic administrator, the browser, cleaning up and the evidence file.
 * Credentials and cookies never enter evidence.
 */
export async function acceptance({ output, scope, notRun }, run) {
  assert.equal(
    localTarget().name,
    "test",
    "Run through scripts/local-test.ps1.",
  );
  const config = localConfig();
  const admin = await adminPool();
  await mkdir(output, { recursive: true });
  const checks = [];
  const identities = [];
  let browser;
  let failure;
  let started = false;
  let currentCheck = "preflight";
  const check = async (name, work) => {
    currentCheck = name;
    try {
      await work();
    } catch (error) {
      // Only while repairing: see every failure of one run. It still fails.
      if (!started || !process.env.STOCKMIND_TEST_KEEP_GOING) throw error;
      process.exitCode = 1;
      failure = { check: name, message: String(error?.message ?? error) };
      console.error(`FAIL ${name}\n${failure.message.slice(0, 900)}`);
      return;
    }
    checks.push({ name, result: "PASS" });
    console.log(`PASS ${name}`);
  };
  const one = async (sql, params) => (await admin.query(sql, params)).rows[0];

  async function clearData() {
    // History is immutable by trigger. Only this Test cluster's superuser may
    // bypass that, for this one transaction, to remove its own fixtures.
    const client = await admin.connect();
    await client.query("begin");
    await client.query("set local session_replication_role = replica");
    for (const table of [
      "stock_movements",
      "stock_batches",
      "invoice_lines",
      "invoices",
      "purchase_order_lines",
      "purchase_orders",
      "products",
      "categories",
      "suppliers",
    ])
      await client.query(`delete from public.${table}`);
    await client.query(
      "update public.business_settings set name = 'İşletmem', phone = null, address = null",
    );
    await client.query("commit");
    client.release();
  }
  const provision = provisioner(config, admin);
  async function addAccount(allowed) {
    const email = `hesap-${randomUUID().slice(0, 8)}@example.invalid`;
    const password = randomBytes(24).toString("base64url");
    const id = await createIdentity(provision, admin, {
      email,
      password,
      allowed,
    });
    identities.push(id);
    return { id, email, password };
  }
  const clearLimits = () =>
    admin.query('delete from stockmind_auth."rateLimit"');
  const errors = [];
  const external = new Set();
  async function openPage(options = {}) {
    const context = await browser.newContext({
      locale: "tr-TR",
      timezoneId: "Europe/Istanbul",
      acceptDownloads: true,
      ...options,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on("pageerror", ({ message }) => errors.push(message.slice(0, 200)));
    page.on("console", (message) => {
      // A refused script or style is reported only here.
      if (/Content Security Policy/i.test(message.text()))
        errors.push(message.text().slice(0, 200));
    });
    page.on("request", (request) => {
      const target = new URL(request.url());
      if (/^https?:$/.test(target.protocol) && target.origin !== config.origin)
        external.add(target.origin);
    });
    return page;
  }
  async function logIn(page, { email, password }) {
    await clearLimits();
    await page.goto(`${config.origin}/giris`);
    await page.getByLabel("E-posta adresi").fill(email);
    await page.getByLabel("Şifre", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Giriş yap", exact: true }).click();
    await expect(page).toHaveURL(`${config.origin}/`);
  }

  try {
    await check("empty separate Test database", async () => {
      assert.equal(config.database.port, 54330);
      const { count } = await one(`select
        (select count(*) from public.allowed_users) + (select count(*) from public.categories) +
        (select count(*) from public.products) + (select count(*) from public.stock_movements) +
        (select count(*) from public.suppliers) + (select count(*) from public.purchase_orders) +
        (select count(*) from stockmind_auth."user") as count`);
      assert.equal(Number(count), 0);
      started = true;
    });
    browser = await chromium.launch({
      channel: process.env.PLAYWRIGHT_CHANNEL || "msedge",
    });
    await run({
      config,
      admin,
      browser,
      check,
      one,
      clearData,
      addAccount,
      provision,
      clearLimits,
      openPage,
      logIn,
      errors,
      external,
      output,
    });
  } catch (error) {
    failure = {
      check: currentCheck,
      message: String(error?.message ?? error).slice(0, 1500),
    };
    console.error(`FAIL ${currentCheck}\n${failure.message}`);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    if (started) {
      await clearData();
      for (const id of identities) {
        await admin.query(
          "delete from public.allowed_users where user_id = $1",
          [id],
        );
        await admin.query("delete from auth.users where id = $1", [id]);
        await admin.query('delete from stockmind_auth."user" where id = $1', [
          id,
        ]);
      }
      await clearLimits();
    }
    await writeFile(
      `${output}/sonuclar.json`,
      `${JSON.stringify(
        {
          checkedAt: new Date().toISOString(),
          scope,
          node: process.version,
          browser: browser?.version(),
          database: `PostgreSQL 17.12 / loopback:${config.database.port}`,
          checks,
          failure: failure ?? null,
          notRun,
        },
        null,
        2,
      )}\n`,
    );
    await admin.end();
  }
}
