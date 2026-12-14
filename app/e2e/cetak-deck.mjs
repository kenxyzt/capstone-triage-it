/** Cetak docs/deck.html ke docs/deck.pdf (6 slide 16:9) lewat Chromium. */
import { chromium } from "playwright-core";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const sini = dirname(fileURLToPath(import.meta.url));
const deck = pathToFileURL(join(sini, "..", "..", "docs", "deck.html")).href;
const keluaran = join(sini, "..", "..", "docs", "deck.pdf");

const browser = process.env.CDP_URL
  ? await chromium.connectOverCDP(process.env.CDP_URL)
  : await chromium.launch();
const context = browser.contexts()[0] ?? (await browser.newContext());
const page = await context.newPage();
await page.goto(deck, { waitUntil: "load" });
await page.waitForTimeout(800);
await page.pdf({
  path: keluaran,
  width: "13.333in",
  height: "7.5in",
  printBackground: true,
  margin: { top: "0", right: "0", bottom: "0", left: "0" },
  preferCSSPageSize: true,
});
await page.close();
await browser.close();
console.log("deck.pdf diperbarui:", keluaran);
process.exit(0);
