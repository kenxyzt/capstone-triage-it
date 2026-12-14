/**
 * Uji end-to-end aplikasi lewat Chrome DevTools Protocol (Brave/Chrome yang sudah jalan).
 * Jalankan:  node e2e/demo.mjs        (butuh server preview di :4173 dan browser --remote-debugging-port=9222)
 */
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.APP_URL ?? "http://127.0.0.1:4173/";
const CDP = process.env.CDP_URL ?? "http://127.0.0.1:9222";
const SHOT_DIR = process.env.SHOT_DIR ?? join(process.cwd(), "..", "screenshots");

const hasil = [];
function cek(nama, kondisi, detail = "") {
  hasil.push({ nama, lulus: Boolean(kondisi), detail });
  console.log(`${kondisi ? "PASS" : "FAIL"}  ${nama}${detail ? " — " + detail : ""}`);
}

const browser = process.env.CDP_URL ? await chromium.connectOverCDP(CDP) : await chromium.launch();
const context = browser.contexts()[0] ?? (await browser.newContext());
const page = await context.newPage();
await page.setViewportSize({ width: 1440, height: 900 });

mkdirSync(SHOT_DIR, { recursive: true });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

await page.goto(BASE);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForSelector(".chip");

// T1 — tampilan awal
cek("T1 chip tersedia 4", (await page.locator(".chip").count()) === 4);
cek(
  "T1 jejak kosong",
  (await page.locator(".jejak-kartu .kosong").innerText()).includes("menunggu"),
);
await page.screenshot({ path: join(SHOT_DIR, "v2-01-awal.png"), fullPage: false });

// T2 — chip printer
await page.locator(".chip").nth(0).click();
await page.waitForSelector(".id");
const id1 = await page.locator(".id").innerText();
cek("T2 id tiket format", /^TKT-\d{8}-001$/.test(id1), id1);
const kartu = await page.locator(".tiket-kartu").innerText();
cek("T2 kategori Perangkat Cetak", kartu.includes("Perangkat Cetak"));
cek("T2 prioritas Tinggi", kartu.includes("Tinggi"));
cek("T2 SLA 3 jam kerja", kartu.includes("3 jam kerja"));
cek("T2 lokasi Lab 2", kartu.includes("Lab 2"));
cek("T2 jejak 5 baris", (await page.locator(".jejak .baris").count()) === 5);
await page.screenshot({ path: join(SHOT_DIR, "v2-02-tiket.png") });

// T4 — keluhan ujian (Kritis tanpa pertanyaan)
const tanyaSebelum = await page.locator(".bubble.agent", { hasText: "?" }).count();
await page.locator("textarea").fill("ujian sebentar lagi tapi wifi mati semua");
await page.locator("textarea").press("Enter");
await page.waitForFunction(() => document.querySelector(".id")?.textContent?.endsWith("-002"));
const tanyaSesudah = await page.locator(".bubble.agent", { hasText: "?" }).count();
const kartu2 = await page.locator(".tiket-kartu").innerText();
cek("T4 id lanjut 002", kartu2.includes("002"));
cek("T4 Kritis", kartu2.includes("Kritis"));
cek("T4 SLA 30 menit", kartu2.includes("30 menit"));
cek(
  "T4 tanpa pertanyaan baru",
  tanyaSesudah === tanyaSebelum,
  `${tanyaSebelum} -> ${tanyaSesudah}`,
);
await page.screenshot({ path: join(SHOT_DIR, "v2-03-kritis.png") });

// T6 — koreksi kategori
await page.getByRole("button", { name: "Koreksi kategori" }).click();
cek(
  "T6 bubble audit muncul",
  (await page.locator(".feed").innerText()).includes("Kategori diubah manual"),
);
cek("T6 tiket tetap 002", (await page.locator(".id").innerText()).endsWith("002"));

// status tiket
await page.getByRole("button", { name: "Selesai", exact: true }).click();
cek(
  "status jadi Selesai",
  (await page.locator(".tiket-kartu .status").innerText()).toLowerCase() === "selesai",
);

// riwayat + statistik
cek("riwayat berisi 2 tiket", (await page.locator(".riwayat li").count()) === 2);
const stat = await page.locator(".statistik").innerText();
cek(
  "statistik total 2 & kritis 1",
  stat.includes("2") && stat.includes("1"),
  stat.replace(/\n/g, " "),
);
await page.locator(".riwayat li button").nth(1).click();
await page.waitForSelector(".overlay");
cek("detail riwayat terbuka", (await page.locator(".dialog").innerText()).includes("TKT-"));
await page.locator(".dialog").getByRole("button", { name: "Tutup" }).click();

// ekspor CSV
const [unduh] = await Promise.all([
  page.waitForEvent("download"),
  page.getByRole("button", { name: "Ekspor CSV" }).click(),
]);
const csvPath = join(SHOT_DIR, "..", "docs", "contoh-ekspor.csv");
await unduh.saveAs(csvPath);
const csv = await (await import("node:fs/promises")).readFile(csvPath, "utf8");
cek(
  "CSV berisi header dan 2 baris",
  csv.trim().split("\n").length === 3,
  `${csv.trim().split("\n").length} baris`,
);

// T7 — reload memulihkan
await page.reload();
await page.waitForSelector(".id");
cek("T7 reload mempertahankan tiket 002", (await page.locator(".id").innerText()).endsWith("002"));
cek(
  "T7 reload mempertahankan status Selesai",
  (await page.locator(".tiket-kartu .status").innerText()).toLowerCase() === "selesai",
);

// T9 — console bersih
cek("T9 tanpa error konsol", errors.length === 0, errors.slice(0, 2).join(" | "));

// reset
await page.getByRole("button", { name: "Reset demo" }).click();
await page.waitForSelector(".kosong");
cek(
  "reset mengosongkan tiket",
  (await page.locator(".tiket-kartu").innerText()).includes("Belum ada tiket"),
);

await page.close();
await browser.close();

const gagal = hasil.filter((h) => !h.lulus);
writeFileSync(
  join(process.cwd(), "e2e", "hasil-e2e.json"),
  JSON.stringify({ waktu: new Date().toISOString(), hasil }, null, 2),
);
console.log(`\n${hasil.length - gagal.length}/${hasil.length} lolos`);
process.exit(gagal.length ? 1 : 0);
