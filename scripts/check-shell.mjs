import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";

const baseURL = process.env.CHECK_BASE_URL ?? "http://127.0.0.1:3000";
const origin = new URL(baseURL);
assert.ok(
  ["127.0.0.1", "localhost"].includes(origin.hostname),
  "Use a local server.",
);
const output = "test-results/faz-2";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
});
const errors = [];
const externalRequests = new Set();
const measurements = [];
const routes = [
  ["/", "Kontrol paneli"],
  ["/urunler", "Ürünler"],
  ["/hareketler", "Stok hareketleri"],
  ["/analiz", "Analiz"],
];

try {
  const page = await browser.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      !message.text().includes("404 (Not Found)")
    )
      errors.push(message.text());
  });
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (
      ["http:", "https:"].includes(url.protocol) &&
      url.origin !== origin.origin
    )
      externalRequests.add(url.origin);
  });

  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const [path, title] of routes) {
      const response = await page.goto(`${baseURL}${path}`);
      assert.equal(response.status(), 200);
      await expect(
        page.getByRole("heading", { name: title, exact: true, level: 1 }),
      ).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const metrics = await page.evaluate(() => ({
        viewport: window.innerWidth,
        contentWidth: document.documentElement.scrollWidth,
        language: document.documentElement.lang,
        interLoaded: document.fonts.check('14px "Inter"'),
      }));
      assert.equal(metrics.language, "tr");
      assert.ok(metrics.interLoaded, "Inter font did not load.");
      assert.ok(
        metrics.contentWidth <= width,
        `${path} overflows at ${width}px`,
      );
      measurements.push({ path, width, status: response.status(), ...metrics });
    }
    await page.goto(baseURL);
    await page.screenshot({
      path: `${output}/panel-${width}.png`,
      fullPage: true,
    });
  }

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(baseURL);
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Ana içeriğe geç" }),
  ).toBeFocused();
  const outline = await page
    .locator(":focus")
    .evaluate((element) => getComputedStyle(element).outlineStyle);
  assert.equal(outline, "solid");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  for (const [path, title] of [...routes.slice(1), routes[0]]) {
    await page
      .getByRole("navigation", { name: "Ana gezinme" })
      .getByRole("link", { name: title, exact: true })
      .click();
    await expect(page).toHaveURL(`${baseURL}${path}`);
    await expect(
      page.getByRole("heading", { name: title, exact: true, level: 1 }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("navigation")
        .getByRole("link", { name: title, exact: true }),
    ).toHaveAttribute("aria-current", "page");
  }

  await page.setViewportSize({ width: 320, height: 720 });
  const opener = page.getByRole("button", { name: "Gezinme menüsünü aç" });
  await opener.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "StockMind" });
  await expect(dialog).toBeVisible();
  for (let index = 0; index < 7; index++) {
    await page.keyboard.press("Tab");
    assert.ok(
      await dialog.evaluate((element) =>
        element.contains(document.activeElement),
      ),
      "Focus escaped the modal.",
    );
  }
  for (let index = 0; index < 7; index++) {
    await page.keyboard.press("Shift+Tab");
    assert.ok(
      await dialog.evaluate((element) =>
        element.contains(document.activeElement),
      ),
      "Reverse focus escaped the modal.",
    );
  }
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
  await opener.click();
  await page.screenshot({ path: `${output}/menu-320.png`, fullPage: false });
  await dialog.getByRole("link", { name: "Ürünler", exact: true }).click();
  await expect(page).toHaveURL(`${baseURL}/urunler`);
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Ürünler", exact: true, level: 1 }),
  ).toBeVisible();
  await opener.click();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(dialog).not.toBeVisible();

  const missing = await page.goto(`${baseURL}/olmayan-sayfa`);
  assert.equal(missing.status(), 404);
  await expect(
    page.getByRole("heading", { name: "Sayfa bulunamadı" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Kontrol paneline dön" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Kontrol paneli",
      exact: true,
      level: 1,
    }),
  ).toBeVisible();

  assert.deepEqual(errors, []);
  assert.deepEqual([...externalRequests], []);
  const result = {
    checkedAt: new Date().toISOString(),
    baseURL,
    browser: browser.version(),
    channel: process.env.PLAYWRIGHT_CHANNEL ?? "chromium",
    measurements,
    checks: {
      desktopNavigation: true,
      currentPageMarker: true,
      keyboardSkipLink: true,
      visibleFocus: true,
      mobileKeyboardOpen: true,
      modalFocusContainment: true,
      escapeAndFocusReturn: true,
      mobileNavigationAndClose: true,
      resizeClosesModal: true,
      notFoundAndReturn: true,
    },
    errors,
    externalRequests: [...externalRequests],
    limits:
      "Shell only. No auth, database, stock, analysis, CSV, screen-reader or full accessibility tests. Loading/error boundaries were not forced.",
  };
  await writeFile(
    `${output}/sonuclar.json`,
    `${JSON.stringify(result, null, 2)}\n`,
  );
  console.log(
    `Passed: ${measurements.length} route/viewport checks, navigation, keyboard, modal, 404. Results: ${output}`,
  );
} finally {
  await browser.close();
}
