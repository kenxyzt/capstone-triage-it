/**
 * Uji Mode AI: (1) Langflow menjawab → bubble "AI" muncul; (2) Langflow gagal → footer jujur,
 * tiket tetap terbit. Endpoint Langflow di-mock lewat page.route supaya tidak butuh server asli.
 */
import { chromium } from "playwright-core";

const APP = process.env.APP_URL ?? "http://127.0.0.1:4173/";
const CDP = process.env.CDP_URL ?? "http://127.0.0.1:9223";

const hasil = [];
const cek = (nama, ok, detail = "") => {
  hasil.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${nama}${detail ? " — " + detail : ""}`);
};

const browser = process.env.CDP_URL ? await chromium.connectOverCDP(CDP) : await chromium.launch();
const context = browser.contexts()[0] ?? (await browser.newContext());
const page = await context.newPage();
await page.setViewportSize({ width: 1366, height: 860 });

let mode = "sukses";
await page.route("**/api/v1/run/**", async (route) => {
  if (mode === "sukses") {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        outputs: [
          {
            outputs: [
              {
                results: {
                  message: {
                    text: "Analisis AI: keluhan printer berdampak luas, prioritas tinggi, mulai dari cek daya dan antrean cetak.",
                  },
                },
              },
            ],
          },
        ],
      }),
    });
  } else {
    await route.abort("failed");
  }
});

await page.goto(APP);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForSelector(".chip");

// aktifkan Mode AI lewat footer
await page.getByRole("button", { name: /Mode AI: mati/i }).click();
await page.getByRole("button", { name: /Simpan & aktifkan/i }).click();
cek(
  "Mode AI aktif setelah disimpan",
  (await page.locator(".kaki").innerText()).includes("Mode AI: aktif"),
);

// 1) Langflow menjawab
await page.locator(".chip").nth(0).click();
await page.waitForSelector(".bubble.ai", { timeout: 8000 });
const teksAi = await page.locator(".bubble.ai").innerText();
cek("bubble AI muncul", teksAi.includes("Analisis AI"), teksAi.slice(0, 60).replace(/\n/g, " "));
cek("tiket tetap terbit", (await page.locator(".id").innerText()).startsWith("TKT-"));

// 2) Langflow gagal — pakai chip wifi (langsung terbit, tanpa pertanyaan)
mode = "gagal";
await page.locator(".chip").nth(2).click();
await page.waitForFunction(
  () => document.querySelector(".kaki")?.innerText.includes("Mode AI: gagal"),
  null,
  { timeout: 15000 },
);
cek("footer jujur saat gagal", true);
await page.waitForTimeout(500);
const kartu = await page.locator(".tiket-kartu").innerText();
cek("tiket tetap terbit walau AI gagal", kartu.includes("002") || kartu.includes("TKT-"));

await page.screenshot({ path: "e2e/mode-ai.png" });
await page.close();
await browser.close();
process.exit(hasil.every(Boolean) ? 0 : 1);
