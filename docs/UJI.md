# Bukti Pengujian

Diuji pada Chrome (Windows 11), file dibuka langsung dari disk (`file://`), tanpa server.
Metode: DOM dijalankan lewat protokol DevTools, klik dan pengetikan nyata — bukan asumsi dari kode.

Tanggal uji: 13 Desember 2026 · file `index.html` 29.087 byte, 666 baris, satu `<script>`.

## Hasil acceptance test

| # | Yang diuji | Hasil | Bukti |
|---|---|---|---|
| T1 | load offline; 4 chip, 5 indikator mati, jejak "menunggu keluhan…", tiket "Belum ada tiket" | **PASS** | `document.title` = "Triage Keluhan IT", 4 `button.chip` |
| T2 | chip printer: tanpa pertanyaan; Perangkat Cetak / Tinggi / 3 jam kerja; Lokasi "Lab 2"; indikator Dampak luas + Perlu kunjungan fisik; 5 baris jejak; id `TKT-20261213-001` | **PASS** | tiket terender lengkap dengan 4 langkah |
| T3 | chip akun: menanyakan lokasi satu kali; jawaban "ruang guru" → Akun & Akses / Tinggi / Ruang Guru | **PASS** | bubble pertanyaan muncul sebelum tiket |
| T4 | "ujian sebentar lagi tapi wifi mati semua" → Kritis / 30 menit | **FAIL** | agent menanyakan lokasi lebih dulu → diperbaiki di ronde 3 (aturan Kritis tanpa klarifikasi) |
| T5 | "halo" → maksimal 2 pertanyaan → Lain-lain / Rendah / 2 hari kerja | **PASS** | 2 pertanyaan lalu tiket 001 |
| T6 | koreksi kategori → kategori maju, langkah berubah, bubble audit muncul, prioritas & SLA tetap | **PASS** | langkah berubah dari rantai "printer" ke rantai "akun" |
| T7 | reload → chat & tiket pulih; tiket berikutnya 002 | **PASS** | id lanjut `TKT-20261213-002` |
| T8 | reset demo → kosong, counter 0 | **PASS** | `localStorage.helpdesk-triage-v1` = `{ticket:null, counter:0}` |
| T9 | console error selama seluruh sesi | **PASS** | 0 error (`window.onerror` hook) |
| T10 | viewport 380 px | **PASS** | `scrollWidth` 365 < 380, tanpa scroll horizontal |

## Uji tambahan yang dijalankan terpisah

| # | Yang diuji | Hasil |
|---|---|---|
| S1 | ukuran file dalam batas (target 28–48 KB, keras 60 KB) | PASS (29.087 byte) |
| S2 | tanpa `innerHTML` untuk teks pengguna, tanpa `console.log`, tanpa `alert` | PASS |
| S3 | seluruh teks UI spec ada (placeholder, greeting, empty state, tombol, 4 SLA) | PASS |
| S4 | design token spec ada (`--bg #0b0d10`, `--accent #f0a92b`, `--critical #ff3b30`, `--ok #3fb950`) | PASS |
| S5 | tanpa dependency eksternal (nol URL `http`) | PASS |
| S6 | satu `<script>`, `'use strict'` | PASS |

## Cara mengulang

1. Buka `index.html` di Chrome.
2. Buka DevTools → Console.
3. Jalankan urutan: chip 1 → cek tiket; reset; chip 2 → jawab "ruang guru"; reset;
   ketik `ujian sebentar lagi tapi wifi mati semua`; ketik `halo`; reload; koreksi kategori; reset demo.
4. Console harus tetap kosong; tiket harus muncul pada setiap langkah sesuai tabel di atas.

## Catatan jujur

T4 **gagal pada build pertama** dan diperbaiki lewat prompt `prompts/05-iterasi-layer2-aturan-kritis.txt`.
Kegagalan ini sengaja didokumentasikan: itu bukti iterasi terarah (slide 162), bukan hasil sekali jadi.

---

## v2 — React + Vite + TypeScript (15 Des 2026)

| Lapis uji | Alat | Hasil |
|---|---|---|
| Unit test mesin aturan | Vitest | **30 / 30 lolos** |
| End-to-end UI | Playwright-core (CDP) | **23 / 23 lolos** |
| Mode AI (jawaban + fallback) | Playwright-core route mock | **5 / 5 lolos** |
| Lint | ESLint (typescript-eslint, react-hooks) | bersih |
| Build | `tsc -b && vite build` | sukses (JS 240 KB / 75 KB gzip) |

Unit test menangkap **bug nyata**: regex kategori `lan` cocok dengan kata "hi**lan**g" sehingga keluhan
"file rapor hilang" salah masuk Jaringan. Diperbaiki dengan batas kata (`\blan\b`) + tes regresi.

File hasil e2e: `app/e2e/hasil-e2e.json`. Jalankan ulang: `npm test` (unit) dan `npm run e2e`
(butuh `npm run preview` + browser dengan `--remote-debugging-port=9222`).

---

## v2.1 — pencarian, backup, a11y (15 Des 2026)

| Lapis uji | Alat | Hasil |
|---|---|---|
| Unit test (mesin + storage + klien Langflow + komponen) | Vitest + RTL/jsdom | **65 / 65 lolos** |
| Coverage (src/engine + src/lib) | v8 | **98,5% lines**, 85,9% branch, 100% fungsi |
| Audit aksesibilitas (3 keadaan layar) | axe-core (WCAG 2.0/2.1 A+AA) | **0 pelanggaran** serious/critical |
| End-to-end UI | Playwright-core | **23 / 23 lolos** |
| Mode AI (mock Langflow) | Playwright-core | **5 / 5 lolos** |

Temuan axe yang diperbaiki: `aria-pressed` tidak sah pada `<span>` indikator, kontras teks redup di
bawah 4.5:1, dan area scroll jejak yang tidak bisa difokus keyboard. Ketiganya diperbaiki di kode,
bukan diabaikan. Audit ikut berjalan di CI (`npm run e2e:a11y`).

### v2.2 — perbaikan UI/UX (15 Des 2026)

Hasil review desain dan yang diubah:

- **Satu scroll per kolom.** Tinggi tetap kartu Jejak & Tiket (nested scrollbar) dihapus; chip contoh
  membungkus (bukan scroll horizontal); scrollbar di-tipiskan. Dokumen tidak lagi bisa digulir di desktop.
- **Kartu Tiket jadi fokus.** Dipindah paling atas kolom kanan, border lebih tegas, kode tiket 17px,
  label field di atas nilai, tombol "Copy tiket" jadi tombol utama (amber).
- **Indikator menyala benar.** Sebelumnya chip padam setelah tiket terbit karena teks keluhan di-reset;
  sekarang indikator membaca tiket aktif (dampak luas + kunjungan fisik terlihat aktif).
- **Komposisi chat.** Percakapan menempel ke bawah (tidak ada ruang kosong menganga), bubble punya
  sudut berbeda untuk agen/pengguna, balasan analisis kini menyebut nomor tiket yang terbit.
- **Tombol Kirim berlabel**, teks minimum 12px, `:focus-visible` amber di semua kontrol, `color-scheme: dark`
  untuk kontrol native, mode `prefers-reduced-motion` tetap dihormati.
- **Verifikasi ulang setelah redesign:** unit 65/65, e2e 23/23, Mode AI 5/5, axe 0 pelanggaran serious/
  critical, mobile 390px tanpa overflow horizontal (`scrollWidth = clientWidth = 380`).
- Tangkapan layar segar: `screenshots/v2-01..v2-05` (skrip `app/e2e/screenshot.mjs`).
