# KONTEKS PROYEK — baca ini dulu sebelum menjawab

## Apa ini
Prototipe capstone "Triage Keluhan IT": satu halaman `index.html` untuk staf IT sekolah.
Keluhan masuk lewat chat, agent menanyakan detail yang kurang, lalu menerbitkan tiket dengan
kategori, prioritas, SLA, dan langkah troubleshooting. Semua deterministik (aturan tetap).

## File di folder ini
| File | Isi | Status |
|---|---|---|
| `01-role-context.txt` | peran + konteks sekolah + keputusan non-negosiasi | acuan |
| `02-task-requirements.txt` | state machine, regex, klasifikasi, prioritas, SLA, langkah, teks UI | acuan |
| `03-constraints-output.txt` | token warna, batas kode, a11y, edge case, Mode AI, tes T1–T10, build 3 pass | acuan |
| `04-ronde2-revisi.txt` | revisi visual ronde 2 (meter, trace, id, tinggi panel, motion) | sudah diterapkan |
| `05-fix-kritis.txt` | aturan: prioritas Kritis tidak boleh ditanya dulu | **BELUM diterapkan** |
| `06-langflow.txt` | Mode AI pindah dari OpenAI-compatible ke endpoint Langflow | **BELUM diterapkan** |
| `index.html` | hasil build (29.087 byte, 666 baris) | ada, 9/10 tes lolos |

## Yang sudah terbukti lewat uji browser
- Tiket `TKT-YYYYMMDD-NNN`, counter persist, reload tidak reset.
- Chip printer → Perangkat Cetak / Tinggi / 3 jam kerja / Lab 2 / 2 indikator / 5 baris jejak.
- Chip akun → menanyakan lokasi satu kali → Akun & Akses / Tinggi.
- "halo" → maksimal 2 pertanyaan → Lain-lain / Rendah.
- Koreksi kategori → kategori maju, bubble audit muncul, prioritas & SLA tidak berubah.
- Reset demo → kosong. Tanpa error console. 380px tanpa scroll horizontal.

## Yang GAGAL dan harus diperbaiki
Keluhan "ujian sebentar lagi tapi wifi mati semua" seharusnya langsung tiket **Kritis / 30 menit**,
tetapi aplikasi menanyakan lokasi lebih dulu. Perbaikan ada di `05-fix-kritis.txt`.

## Keputusan yang terkunci — jangan diubah tanpa diminta
1. Aturan tetap adalah sumber kebenaran. LLM hanya menambah satu kalimat analisis.
2. Mode AI default MATI, dan kalau gagal aplikasi tetap jalan penuh.
3. Satu file, vanilla JS, tanpa library, tanpa CDN, tanpa emoji, tanpa gradient dekoratif.
4. Teks UI, token warna, dan angka SLA persis seperti `02`/`03`. Jangan mengarang nilai baru.
5. Keluhan prioritas Kritis tidak boleh ditahan pertanyaan klarifikasi.

## Cara kerja yang wajib dipatuhi
- Baca file yang relevan dari disk, jangan minta isinya ditempel ke chat.
- Satu tool call maksimal ±250 baris. File besar ditulis bertahap, lalu disambung pakai edit.
- Jangan pernah menempel isi `index.html` di chat. Tulis lewat tool.
- Setelah setiap perubahan: tulis ulang file, jalankan ulang tes yang relevan, laporkan PASS/FAIL apa adanya.
- Jangan menambah fitur yang tidak diminta.

## Riwayat kegagalan yang jangan diulang
- Menulis seluruh `index.html` (±30 KB) dalam satu tool call → proses berhenti tanpa file.
  Solusi: tiga pass (struktur+CSS, logika, interaksi+edge case).
- Menempel brief panjang sebagai argumen CLI → model tidak pernah menerima giliran.
  Solusi: suruh dia membaca file.
