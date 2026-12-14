# Screenshot yang wajib diambil

Ambil di mesin ini, **1440×900**, PNG, tanpa jendela lain di belakang yang bukan bagian demo,
tanpa API key / token yang terbaca, maksimal 10 MB per file (syarat form).

| No | Nama file | Isi yang harus kelihatan | Diambil di |
|---|---|---|---|
| 1 | `01-prompt-layer1.png` | prompt Layer 1 terkirim, jawaban Bob mulai | panel IBM Bob |
| 2 | `02-prompt-layer2.png` | prompt Layer 2 terkirim (state machine terlihat) | panel IBM Bob |
| 3 | `03-prompt-layer3.png` | prompt Layer 3 terkirim + laporan PASS/FAIL T1–T10 | panel IBM Bob |
| 4 | `04-tampilan-awal.png` | tampilan pertama: greeting, 4 chip, indikator mati, jejak "menunggu keluhan…" | browser (sudah ada) |
| 5 | `05-tiket-terbit.png` | tiket lengkap: `TKT-…-001`, kategori, prioritas, SLA, lokasi, langkah, jejak 5 baris | browser (sudah ada) |
| 6 | `06-kritis.png` | keluhan ujian → tiket Kritis / 30 menit tanpa pertanyaan | browser (setelah fix ronde 3) |
| 7 | `07-koreksi-kategori.png` | setelah "Koreksi kategori": langkah berubah + bubble audit | browser |
| 8 | `08-langflow.png` | flow Langflow "Triage IT Analyst" jalan + jawaban di Playground | Langflow |
| 9 | `09-bob-utama.png` | layar utama IBM Bob terbuka (bukti eksplorasi, email login terlihat) | IBM Bob |

Aturan pengambilan:

1. Jangan memperlihatkan API key, `.env`, atau data pribadi siapa pun.
2. Untuk screenshot di browser, tutup dulu jendela lain supaya background tetap wallpaper desktop.
3. Simpan di folder ini dengan nama persis seperti tabel (form membaca nama file saat dilampirkan).
4. Setelah semua terkumpul, isi `docs/DRAFT-SUBMISSION.md` bagian 8.

## Tangkapan layar aplikasi v2 (otomatis)

`app/e2e/screenshot.mjs` mengambil ulang tangkapan layar aplikasi React (bukan versi satu-file) ke
folder ini. Jalankan `npm run preview` di satu terminal, lalu dari folder `app`:

```
node e2e/screenshot.mjs          # butuh CDP di 127.0.0.1:9223
```

Hasil: `v2-01-awal.png`, `v2-02-tiket.png`, `v2-03-kritis.png`, `v2-04-dialog.png`,
`v2-05-mobile.png` (390×844). Skrip mencetak `scrollWidth` vs `clientWidth` supaya overflow
horizontal langsung kelihatan.
