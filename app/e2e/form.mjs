/**
 * Isi form konfirmasi IBM SkillsBuild × Hacktiv8 (Submission Session 1).
 * Menyambung ke Brave yang sudah login Google, mengisi halaman 1, lanjut ke halaman 2,
 * lalu mengunggah 4 lampiran lewat file chooser asli.
 *
 * Pakai:  WA="+62..." node e2e/form.mjs
 * Skrip BERHENTI sebelum menekan Kirim — submission tetap keputusan manusia.
 */
import { chromium } from "playwright-core";
import { existsSync } from "node:fs";
import { join } from "node:path";

const FORM =
  "https://docs.google.com/forms/d/e/1FAIpQLSe26DcpTc2fn7R_ahhrW__2MXqlId4wpcIn2ZfY5Cxml-_3Kw/viewform";
const CDP = process.env.CDP_URL ?? "http://127.0.0.1:9222";
const WA = process.env.WA ?? "";
const FILES = process.env.FILES ?? "C:/Users/ken/Downloads/IBM-CREDENTIALS";

const lampiran = [
  "Sertifikat-1-Introduction-to-Large-Language-Models.pdf",
  "Sertifikat-2-Intelligent-by-Design-Build-an-AI-Agent.pdf",
  "credly-build-an-ai-agent.png",
  "Sertifikat-3-Lab-Troubleshoot-Your-Code-Using-IBM-Bob.pdf",
];

for (const f of lampiran) {
  if (!existsSync(join(FILES, f))) throw new Error(`file tidak ada: ${join(FILES, f)}`);
}
if (!WA) {
  console.error('WA belum diisi. Jalankan dengan: WA="+62..." node e2e/form.mjs');
  process.exit(2);
}

const browser = await chromium.connectOverCDP(CDP);
const context = browser.contexts()[0] ?? (await browser.newContext());
const page = await context.newPage();
await page.setViewportSize({ width: 1440, height: 960 });
await page.goto(FORM, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2500);

const sudahMasuk = (await page.locator("body").innerText()).includes("kenny.ep23@gmail.com");
console.log("login Google:", sudahMasuk ? "ya" : "TIDAK — hentikan, isi manual");
if (!sudahMasuk) process.exit(3);

async function isi(label, nilai) {
  const el = page.locator(`input[aria-label="${label}"]`).first();
  await el.fill(nilai);
  console.log(`isi ${label}: ${nilai}`);
}

await isi("Nama Lengkap", "Kenny Edyana Putra");
await isi("Email IBM SkillsBuild", "kenny.ep23@gmail.com");
await isi("Nomor WhatsApp", WA);

await page.getByRole("radio", { name: "IT - AI Agent for Programming", exact: false }).click();
await page.getByRole("radio", { name: "UBSI - 12 Desember 2026", exact: false }).click();
await page.getByRole("radio", { name: "Universitas BSI", exact: false }).click();
console.log("pilihan: IT / UBSI 12 Des 2026 / Universitas BSI");

await page.getByRole("button", { name: /Berikutnya|Next/i }).click();
await page.waitForTimeout(2500);
const halaman2 = (await page.locator("body").innerText()).includes("Submission Session 1");
console.log("halaman 2 terbuka:", halaman2);
if (!halaman2) process.exit(4);

for (let i = 0; i < lampiran.length; i += 1) {
  const tombol = page.getByRole("button", { name: /Tambahkan file|Add file/i }).nth(i);
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), tombol.click()]);
  await chooser.setFiles(join(FILES, lampiran[i]));
  await page.waitForTimeout(3500);
  console.log(`lampiran ${i + 1}/${lampiran.length}: ${lampiran[i]}`);
}

await page.screenshot({ path: join(process.cwd(), "e2e", "form-terisi.png"), fullPage: true });
const terpasang = await page.locator("body").innerText();
console.log(
  "\nfile terpasang:",
  lampiran.filter((f) => terpasang.includes(f.split("-")[0])).length,
  "dari",
  lampiran.length,
);
console.log("Halaman dibiarkan terbuka di Brave. Periksa, lalu klik Kirim manual.");
await browser.close();
