/**
 * Audit aksesibilitas otomatis (axe-core, WCAG 2.0/2.1 A + AA) pada tiga keadaan:
 * awal, setelah tiket terbit, dan saat dialog riwayat terbuka.
 * Gagal (exit 1) kalau ada pelanggaran level serious/critical.
 */
import { AxeBuilder } from "@axe-core/playwright";
import { chromium } from "playwright-core";

const APP = process.env.APP_URL ?? "http://127.0.0.1:4173/";
const CDP = process.env.CDP_URL ?? "http://127.0.0.1:9223";

const browser = process.env.CDP_URL ? await chromium.connectOverCDP(CDP) : await chromium.launch();
const context = browser.contexts()[0] ?? (await browser.newContext());
const page = await context.newPage();
await page.setViewportSize({ width: 1440, height: 900 });
// audit dijalankan dengan reduced-motion supaya tidak menangkap elemen yang sedang fade-in
await page.emulateMedia({ reducedMotion: "reduce" });

await page.goto(APP);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForSelector(".chip");

let pelanggaranBerat = 0;

async function audit(nama) {
  const hasil = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const berat = hasil.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  console.log(`${nama}: ${hasil.violations.length} pelanggaran (${berat.length} serious/critical)`);
  for (const v of hasil.violations) {
    console.log(`  - [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node)`);
    for (const n of v.nodes.slice(0, 2)) console.log(`      target: ${n.target.join(" ")}`);
  }
  pelanggaranBerat += berat.length;
  return hasil.violations.length;
}

await audit("keadaan awal");

await page.locator(".chip").nth(0).click();
await page.waitForSelector(".id");
await page.waitForTimeout(1800);
await audit("setelah tiket terbit");

await page.locator(".riwayat li button").first().click();
await page.waitForSelector(".overlay");
await audit("dialog riwayat terbuka");
await page.keyboard.press("Escape");
const dialogTertutup = (await page.locator(".overlay").count()) === 0;
console.log(dialogTertutup ? "PASS  Esc menutup dialog riwayat" : "FAIL  Esc tidak menutup dialog");

await page.close();
await browser.close();
process.exit(pelanggaranBerat > 0 || !dialogTertutup ? 1 : 0);
