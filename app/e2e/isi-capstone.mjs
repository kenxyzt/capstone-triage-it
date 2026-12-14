/**
 * Isi form capstone IBM SkillsBuild × Hacktiv8 (bit.ly/capstone-uni).
 * Menyambung ke Brave yang sudah login Google: isi 6 field, lanjut halaman 2,
 * unggah 4 lampiran lewat file chooser asli. BERHENTI sebelum tombol Kirim.
 *
 * Pakai:  WA="+62..." node e2e/isi-capstone.mjs
 */
import { chromium } from "playwright-core";
import { existsSync, mkdirSync } from "node:fs";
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
  console.error('WA belum diisi. Jalankan: WA="+62..." node e2e/isi-capstone.mjs');
  process.exit(2);
}

const browser = await chromium.connectOverCDP(CDP);
const context = browser.contexts()[0] ?? (await browser.newContext());
const page = await context.newPage();
await page.setViewportSize({ width: 1440, height: 1000 });
await page.goto(FORM, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(3000);

const masuk = (await page.locator("body").innerText()).includes("kenny.ep23@gmail.com");
console.log("login Google:", masuk ? "kenny.ep23@gmail.com" : "TIDAK TERDETEKSI");
if (!masuk) process.exit(3);

const item = (i) => page.locator('div[role="listitem"]').nth(i);

async function isiTeks(i, nilai, label) {
  const el = item(i).locator("input[type=text], textarea").first();
  await el.click();
  await el.fill(nilai);
  console.log(`OK ${label}: ${nilai}`);
}

async function pilihRadio(i, nama) {
  await item(i).getByRole("radio", { name: nama, exact: false }).first().click();
  console.log(`OK pilihan: ${nama}`);
}

await isiTeks(0, "Kenny Edyana Putra", "Nama Lengkap");
await isiTeks(1, "kenny.ep23@gmail.com", "Email IBM SkillsBuild");
await isiTeks(2, WA, "Nomor WhatsApp");
console.log("cek nilai WA di form:", await item(2).locator("input").first().inputValue());
await pilihRadio(3, "IT - AI Agent for Programming");
await pilihRadio(4, "UBSI - 12 Desember 2026");
await pilihRadio(5, "Universitas BSI");

// checkbox wajib: "Rekam kenny.ep23@gmail.com sebagai email yang disertakan dengan respons saya"
const kotakEmail = page.getByRole("checkbox").first();
if ((await kotakEmail.count()) > 0 && !(await kotakEmail.isChecked())) {
  await kotakEmail.check();
  console.log("OK centang: rekam email akun Google");
}

await page.getByRole("button", { name: /Berikutnya|Next/i }).click();
await page.waitForTimeout(3000);
// halaman 2: topik capstone (radio "Yang lain:" + teks) dan tools (radio IBM Bob)
const teksHal2 = await page.locator("body").innerText();
if (!teksHal2.includes("Submission Session 1") && teksHal2.includes("Judul Topic")) {
  await page
    .getByText(/^Yang lain\s*:?$/)
    .first()
    .click();
  await page
    .locator('div[role="listitem"] input[type="text"], div[role="listitem"] textarea')
    .first()
    .fill("Triage Keluhan IT — agent triage keluhan untuk staf IT sekolah");
  await page.locator('div[role="listitem"]').nth(2).locator('[role="radio"]').last().click();
  console.log("OK halaman 2: topik kustom + tools IBM Bob");
  await page.getByRole("button", { name: /Berikutnya|Next/i }).click();
  await page.waitForTimeout(3000);
}

const diHalaman2 = (await page.locator("body").innerText()).includes("Submission Session 1");
console.log("halaman 2 (Submission Session 1):", diHalaman2 ? "terbuka" : "GAGAL");
if (!diHalaman2) {
  const items = await page.evaluate(() =>
    [...document.querySelectorAll('div[role="listitem"]')].map((it, i) => ({
      i,
      teks: (it.innerText || "").replace(/\s+/g, " ").trim().slice(0, 260),
      radio: [...it.querySelectorAll('[role="radio"],[role="checkbox"]')].map((r) =>
        (r.getAttribute("aria-label") || r.innerText || "").trim().slice(0, 60),
      ),
      input: it.querySelectorAll("input[type=text], textarea").length,
    })),
  );
  console.log("HALAMAN SEKARANG:");
  for (const it of items) console.log(` [${it.i}] ${it.teks} | opsi: ${it.radio.join(" / ")}`);
  await page.screenshot({ path: join(process.cwd(), "e2e", "form-halaman2.png"), fullPage: true });
  process.exit(4);
}

for (let i = 0; i < lampiran.length; i += 1) {
  const tombol = page.getByRole("button", { name: /Tambahkan file|Add file/i }).nth(i);
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), tombol.click()]);
  await chooser.setFiles(join(FILES, lampiran[i]));
  await page.waitForTimeout(4000);
  console.log(`OK lampiran ${i + 1}: ${lampiran[i]}`);
}

mkdirSync(join(process.cwd(), "e2e"), { recursive: true });
await page.screenshot({
  path: join(process.cwd(), "e2e", "form-capstone-terisi.png"),
  fullPage: true,
});
console.log("\nSelesai. Form dibiarkan terbuka — periksa lalu tekan Kirim manual.");
await browser.close();
