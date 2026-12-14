/** Baca struktur form capstone (daftar pertanyaan + jenis input) tanpa mengisi apa pun. */
import { chromium } from "playwright-core";

const FORM =
  "https://docs.google.com/forms/d/e/1FAIpQLSe26DcpTc2fn7R_ahhrW__2MXqlId4wpcIn2ZfY5Cxml-_3Kw/viewform";
const browser = await chromium.connectOverCDP("http://127.0.0.1:9222");
const context = browser.contexts()[0] ?? (await browser.newContext());
const page = await context.newPage();
await page.setViewportSize({ width: 1440, height: 1000 });
await page.goto(FORM, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(3500);

console.log("URL :", page.url());
console.log("JUDUL:", await page.title());
const login = (await page.locator("body").innerText()).includes("kenny.ep23@gmail.com");
console.log("login:", login ? "kenny.ep23@gmail.com" : "TIDAK TERDETEKSI");

let halaman = 1;
for (;;) {
  const data = await page.evaluate(() => {
    const items = [...document.querySelectorAll('div[role="listitem"]')];
    return items.map((it, i) => {
      const heading = it.querySelector('[role="heading"]');
      const teks = (heading ? heading.innerText : (it.innerText.split("\n")[0] ?? ""))
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 200);
      const deskripsi = (it.innerText || "").replace(/\s+/g, " ").trim().slice(0, 400);
      const teksInput = [...it.querySelectorAll("input[type=text], textarea")].length;
      const radio = [...it.querySelectorAll('div[role="radio"]')].map((r) =>
        (r.getAttribute("aria-label") || r.innerText || "").trim().slice(0, 90),
      );
      const cek = [...it.querySelectorAll('div[role="checkbox"]')].map((r) =>
        (r.getAttribute("aria-label") || r.innerText || "").trim().slice(0, 90),
      );
      const file = it.querySelectorAll("input[type=file]").length;
      const tombolFile = /Tambahkan file|Add file/i.test(it.innerText || "");
      return {
        i,
        teks,
        deskripsi,
        teksInput,
        radio,
        cek,
        file,
        tombolFile,
        wajib: /\*/.test(deskripsi),
      };
    });
  });

  console.log(`\n===== HALAMAN ${halaman} (${data.length} item) =====`);
  for (const d of data) {
    const jenis = [
      d.teksInput ? `${d.teksInput} isian` : "",
      d.file || d.tombolFile ? "UPLOAD FILE" : "",
      d.radio.length ? `radio(${d.radio.length})` : "",
      d.cek.length ? `checkbox(${d.cek.length})` : "",
    ]
      .filter(Boolean)
      .join(", ");
    console.log(`\n[${d.i}] ${d.teks}`);
    console.log(`    jenis: ${jenis || "?"} | wajib: ${d.wajib}`);
    if (d.radio.length) console.log(`    opsi: ${d.radio.slice(0, 8).join(" | ")}`);
    if (d.cek.length) console.log(`    cek: ${d.cek.slice(0, 8).join(" | ")}`);
    if (!d.radio.length && !d.cek.length && d.deskripsi.length > d.teks.length + 10)
      console.log(`    ket: ${d.deskripsi.slice(d.teks.length, 320)}`);
  }

  const next = page.getByRole("button", { name: /Berikutnya|Next/i });
  if ((await next.count()) === 0) break;
  await next.click();
  await page.waitForTimeout(2500);
  halaman += 1;
  if (halaman > 8) break;
}

await page.screenshot({ path: "e2e/capstone-form.png", fullPage: true });
await page.close();
await browser.close();
