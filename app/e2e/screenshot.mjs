/**
 * Tangkap tangkapan layar segar dari aplikasi yang sedang berjalan.
 * Pakai: npm run preview (terminal lain) lalu `node e2e/screenshot.mjs`.
 */
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const APP = process.env.APP_URL ?? "http://127.0.0.1:4173/";
const KELUAR = process.env.KELUAR ?? "../screenshots";
mkdirSync(KELUAR, { recursive: true });

const browser = await chromium.connectOverCDP(process.env.CDP_URL ?? "http://127.0.0.1:9223");
const context = browser.contexts()[0];
const page = await context.newPage();
await page.setViewportSize({ width: 1440, height: 900 });
await page.emulateMedia({ reducedMotion: "reduce" });

await page.goto(APP);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForSelector(".chip");
await page.waitForTimeout(300);

async function metrik(label) {
  const m = await page.evaluate(() => ({
    lebar: document.documentElement.scrollWidth,
    tampak: document.documentElement.clientWidth,
    tinggi: document.documentElement.scrollHeight,
  }));
  console.log(`${label}: scrollWidth=${m.lebar} clientWidth=${m.tampak} scrollHeight=${m.tinggi}`);
}

await metrik("awal");
await page.screenshot({ path: `${KELUAR}/v2-01-awal.png` });

await page.locator(".chip").nth(0).click();
await page.waitForSelector(".id");
await page.waitForTimeout(400);
await metrik("tiket");
await page.screenshot({ path: `${KELUAR}/v2-02-tiket.png` });

await page.locator("textarea").fill("ujian sebentar lagi tapi wifi mati semua");
await page.locator("textarea").press("Enter");
await page.waitForTimeout(500);
await metrik("kritis");
await page.screenshot({ path: `${KELUAR}/v2-03-kritis.png` });

// riwayat: buka dialog
await page.locator(".riwayat li button").first().click();
await page.waitForSelector(".dialog");
await page.waitForTimeout(200);
await page.screenshot({ path: `${KELUAR}/v2-04-dialog.png` });
await page.keyboard.press("Escape");

// mobile 390px
const hp = await context.newPage();
await hp.setViewportSize({ width: 390, height: 844 });
await hp.emulateMedia({ reducedMotion: "reduce" });
await hp.goto(APP);
await hp.evaluate(() => localStorage.clear());
await hp.reload();
await hp.waitForSelector(".chip");
await hp.waitForTimeout(300);
const mHp = await hp.evaluate(() => ({
  lebar: document.documentElement.scrollWidth,
  tampak: document.documentElement.clientWidth,
}));
console.log(`mobile 390: scrollWidth=${mHp.lebar} clientWidth=${mHp.tampak}`);
await hp.screenshot({ path: `${KELUAR}/v2-05-mobile.png`, fullPage: false });
await hp.close();

await page.close();
await browser.close();
console.log("selesai");
