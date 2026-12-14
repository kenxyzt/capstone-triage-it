# Triage Keluhan IT

Agent triage keluhan IT untuk staf tata usaha sekolah. Satu halaman, tanpa server, tanpa login:
keluhan masuk lewat chat, agent menanyakan detail yang kurang (maksimal dua pertanyaan), lalu
menerbitkan tiket berisi **kategori, prioritas, SLA, dan langkah troubleshooting**.

Dibangun untuk **Capstone Project — Track IBM Bob**, sesi IBM SkillsBuild × Hacktiv8 × UBSI
(12 Desember 2026).

---

## Masalah yang dipecahkan

Keluhan IT di sekolah datang lewat chat pribadi, lisan di koridor, dan kertas — tanpa format seragam.
Staf IT harus menebak urgensi, menanyakan ulang hal yang sama, dan tidak punya catatan tiket. Akibatnya
keluhan yang berdampak ke ujian bisa kalah cepat dari keluhan sepele yang disampaikan lebih keras.

Agent ini menutup celah itu: satu pintu masuk, pertanyaan terstruktur, keputusan yang bisa dijelaskan,
dan tiket yang bisa disalin ke sistem tiket sekolah.

## Target pengguna

1. **Staf IT sekolah** — butuh keputusan cepat dan konsisten.
2. **Guru / staf administrasi** — butuh tahu keluhannya tercatat dan apa yang harus dilakukan.
3. **Koordinator** — butuh gambaran keluhan dan tenggatnya tanpa bertanya.

---

## Demo online

**https://kenxyzt.github.io/capstone-triage-it/** (GitHub Pages, otomatis dari branch `master`)

## Stack & cara menjalankan (v2)

| Bagian | Teknologi |
|---|---|
| UI | React 19 + TypeScript, Vite 7 |
| Mesin aturan | TypeScript murni di `app/src/engine/triage.ts` (tanpa DOM, bisa diuji) |
| Uji | Vitest (unit), Playwright-core (e2e lewat CDP), ESLint |
| Mode AI | Langflow (`langflow/`) — opsional, selalu punya fallback |
| Deploy | GitHub Actions → GitHub Pages |

```bash
cd app
npm ci
npm run dev        # http://localhost:5173
npm test           # 30 unit test mesin triage
npm run lint
npm run build
npm run preview    # http://127.0.0.1:4173
```

Versi pertama (satu file HTML, tanpa build) diarsipkan di `legacy/index.html` — masih bisa dibuka langsung.
State v2 disimpan di `localStorage` (`helpdesk-triage-v2`), jadi reload tidak menghilangkan tiket.

**Fitur v2:** riwayat tiket + detail (dengan pencarian dan filter kategori/prioritas/status),
status tiket (Baru/Dikerjakan/Selesai), statistik sesi, ekspor CSV, ekspor/impor backup JSON,
migrasi otomatis data v1, dan Mode AI opsional (default mati) yang memanggil endpoint Langflow.
Kalau Langflow mati, alamat salah, atau timeout, aplikasi tetap berjalan penuh dengan aturan tetap
dan footer menampilkan `Mode AI: gagal (pakai aturan tetap)`.

---

## Cara kerja (ringkas)

```
keluhan masuk
   │
   ├─ ekstraksi slot (objek, gejala, lokasi, waktu)         regex, bukan LLM
   ├─ cek kelengkapan → maksimal 2 pertanyaan klarifikasi
   ├─ prioritas dihitung lebih dulu
   │     └─ jika Kritis → JANGAN bertanya, langsung terbitkan tiket
   ├─ klasifikasi kategori (5 kategori)
   ├─ prioritas berjenjang (Kritis / Tinggi / Sedang / Rendah)
   ├─ SLA 30 menit · 3 jam · 8 jam · 2 hari kerja
   ├─ langkah troubleshooting per kategori (maks 4 langkah)
   └─ tiket TKT-YYYYMMDD-NNN + jejak agent 5 baris
```

Detail aturan ada di [`docs/ARSITEKTUR.md`](docs/ARSITEKTUR.md). Semua keputusan **deterministik** —
tidak ada tebakan model di jalur keputusan.

---

## Prompt layering (3 layer, sesuai slide 161)

| Layer | File | Isi |
|---|---|---|
| 1 · Role & Context | `prompts/01-layer1-role-context.txt` | peran senior frontend engineer, konteks sekolah, dua keputusan non-negosiasi, quality bar |
| 2 · Task & Requirements | `prompts/02-layer2-task-requirements.txt` | state machine + tabel transisi, regex slot, kategori, indikator, prioritas, SLA, langkah, teks UI verbatim, fixture E1–E5 |
| 3 · Constraints & Output | `prompts/03-layer3-constraints-output.txt` | batas file & kode, design token hex, aksesibilitas, 10 edge case, Mode AI, 10 acceptance test, deliverable 3 pass |

## Iterasi terarah (targeted refinement, slide 162)

| Ronde | Layer yang disentuh | Perubahan | Alasan |
|---|---|---|---|
| 1 | 1 → 2 → 3 | build awal | dasar |
| 2 | **Layer 3** | meter animasi 200 ms, jejak bertahap 320 ms, tinggi panel 148/232 px, bubble 120 ms + `prefers-reduced-motion`, umpan balik "Tersalin" 1,2 s | desain terasa datar dan layout bergeser |
| 3 | **Layer 2** | prioritas **Kritis tidak boleh ditanyai klarifikasi** | keluhan ujian harus langsung jadi tiket |
| 4 | **Layer 3** | Mode AI diarahkan ke endpoint Langflow, timeout 12 s, fallback ke aturan | integrasi agent, tanpa memblokir demo |

Satu masalah = satu layer. Layer 1 tidak diubah setelah dikunci.

---

## Hasil pengujian

Diuji dengan klik nyata di Chrome (bukan asumsi). Detail di [`docs/UJI.md`](docs/UJI.md).

| # | Uji | Hasil |
|---|---|---|
| T1 | load offline, 4 chip, empty state | PASS |
| T2 | chip printer → Perangkat Cetak / Tinggi / 3 jam / `TKT-YYYYMMDD-001` | PASS |
| T3 | chip akun → tanya lokasi sekali → Akun & Akses / Tinggi | PASS |
| T4 | keluhan ujian → Kritis / 30 menit | FAIL → diperbaiki di ronde 3 |
| T5 | "halo" → maks 2 pertanyaan → Lain-lain / Rendah | PASS |
| T6 | koreksi kategori → langkah berubah + audit, prioritas tetap | PASS |
| T7 | reload → tiket pulih, nomor lanjut 002 | PASS |
| T8 | reset demo → kosong, counter 0 | PASS |
| T9 | console error | PASS (nol) |
| T10 | 380 px → tanpa scroll horizontal | PASS |

---

## Struktur folder

```
index.html                 aplikasi (satu file, vanilla JS)
prompts/                   bahan prompt 3 layer + 3 ronde iterasi
langflow/                  flow "Triage IT Analyst" (JSON) + cara pasang
docs/ARSITEKTUR.md         aturan triage, state machine, tabel prioritas
docs/UJI.md                bukti pengujian + cara mengulang
docs/DRAFT-SUBMISSION.md   teks siap tempel ke form capstone
docs/KONTEKS-PROYEK.md     ringkasan status & keputusan yang dikunci
screenshots/               bukti visual (lihat screenshots/README.md)
```

## Batasan yang disengaja

1. Tanpa backend, tanpa database, tanpa login — supaya bisa dibuka juri dari file mana pun.
2. Tanpa library eksternal — tidak ada CDN yang bisa mati saat demo.
3. Keputusan triage bukan hasil LLM — bisa dijelaskan baris per baris kalau ditanya.
4. Mode AI default mati — demo tidak bergantung pada jaringan.

## Lisensi

MIT.
