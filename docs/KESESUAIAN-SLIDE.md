# Kesesuaian dengan Slide IBM (audit jujur)

Sumber: deck "AI Agent for Programming" — slide 125 (submission), 160–163 (track IBM Bob,
3 layer wajib, targeted refinement), 126 (sertifikat).

## 1. Tiga layer wajib (slide 161)

| Layer | Tuntutan slide | Artefak | Status |
|---|---|---|---|
| 1 · Role & Context | peran, tema challenge, batasan teknologi wajib | `prompts/01-layer1-role-context.txt` | ada — termasuk STACK CONSTRAINT v2 (Vite+React+TS, tanpa backend/CDN) |
| 2 · Task & Requirements | fitur konkret, alur interaksi, struktur konten | `prompts/02-task-requirements.txt` + `07-ronde5-layer2-fitur-lanjutan.txt` | ada — state machine, regex, 5 kategori, 5 indikator, SLA, langkah, teks UI verbatim |
| 3 · Constraints & Output | format file, standar visual, aksesibilitas, kriteria lulus | `prompts/03-constraints-output.txt` + `04`, `08` | ada — token warna, 10 edge case, 10 acceptance test, build 3 pass; v2: TypeScript strict, unit/e2e, lint, CI |

## 2. Targeted refinement (slide 162) — satu masalah = satu layer

| Ronde | Layer | Masalah | File |
|---|---|---|---|
| 2 | 3 | desain datar, layout melompat | `04-iterasi-layer3-visual.txt` |
| 3 | 2 | T4 gagal: keluhan ujian ditanya dulu | `05-iterasi-layer2-aturan-kritis.txt` |
| 4 | 3 | integrasi AI tanpa memblokir demo | `06-iterasi-layer3-integrasi-langflow.txt` |
| 5 | 2 | butuh riwayat, status, statistik, ekspor | `07-ronde5-layer2-fitur-lanjutan.txt` |
| 6 | 3 | migrasi stack + mutu (test, lint, CI) | `08-ronde6-layer3-stack.txt` |

Layer 1 tidak diubah setelah dikunci (hanya ditambah blok STACK CONSTRAINT saat migrasi v2).

## 3. Item submission (slide 125)

| Item | Artefak | Status |
|---|---|---|
| Project Overview | `docs/DRAFT-SUBMISSION.md` | siap |
| Prompt Architecture | `prompts/`, `docs/ARSITEKTUR.md` | siap |
| Screenshot Prompt IBM Bob | `screenshots/` | **perlu diambil manual** (Bob tidak terekam) |
| Screenshot Playground / hasil uji | `screenshots/v2-01-awal.png`, `v2-02-tiket.png`, `v2-03-kritis.png` | siap |
| Link Project publik | https://github.com/kenxyzt/capstone-triage-it · https://kenxyzt.github.io/capstone-triage-it/ | siap |
| Bukti eksplorasi IBM Bob | email `kenny.ep23@gmail.com` + screenshot layar utama | **perlu diambil manual** |

## 4. Catatan jujur — apa yang bisa dianggap melenceng

1. **Track IBM Bob.** Versi 1 dibangun lewat OpenCode di dalam IBM Bob dengan 3 layer + iterasi
   (bukti: `prompts/01–06`). Migrasi v2 (React/TypeScript, `app/`) dikerjakan asisten (Hermes),
   bukan lewat Bob. Kalau reviewer menuntut seluruh kode lahir dari Bob: paste
   `prompts/08-ronde6-layer3-stack.txt` ke Bob lalu screenshot hasilnya.
2. **Stack bukan HTML tunggal lagi.** Slide 161 hanya *contoh* batasan teknologi ("HTML/CSS murni");
   batasan wajib ditentukan peserta sendiri dan sudah ditulis di Layer 1. Versi satu file tetap
   ada di `legacy/index.html` supaya jejak iterasi kelihatan.
3. **Screenshot belum lengkap.** Dua item di tabel 3 masih manual — tidak ada cara teknis
   mengambilnya tanpa membuka IBM Bob.
4. **Sertifikat capstone** baru terbit H+60 (≈10 Feb 2027); yang bisa diunduh sekarang hanya
   completion certificate 3 course + badge Credly (sudah diunduh ke `Downloads\IBM-CREDENTIALS`).

Kesimpulan: substansi tidak melenceng dari slide; yang tersisa cuma dua screenshot manual dan
satu keputusan (apakah migrasi v2 perlu diulang lewat Bob untuk bukti).
