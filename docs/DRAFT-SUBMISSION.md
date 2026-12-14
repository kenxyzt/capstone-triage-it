# DRAFT SUBMISSION CAPSTONE — tinggal copy-paste ke form

Sumber syarat: slide 125 (Submit Capstone Project), slide 161–163 (3 Layer & Targeted Refinement).

## 1. Email login trial IBM Bob
kenny.ep23@gmail.com

## 2. Judul Capstone Project
Triage Keluhan IT — Agent Penilai Prioritas Keluhan untuk Staf IT Sekolah

## 3. Ringkasan Project (1–2 paragraf)
Triage Keluhan IT adalah prototipe agent helpdesk untuk staf IT Sekolah Islam Ummul Quro Bogor.
Keluhan masuk lewat satu kotak chat — "printer lab 2 gak mau nyetak", "akun email guru baru belum
bisa login", "wifi ruang guru putus-nyambung sejak pagi". Agent memeriksa kelengkapan informasi,
menanyakan maksimal dua detail yang kurang (lokasi dan perangkat), lalu menerbitkan tiket berisi
kategori, prioritas, SLA, dan langkah troubleshooting yang bisa langsung dieksekusi.

Seluruh keputusan triage dijalankan oleh aturan tetap yang deterministik sehingga bisa dijelaskan
baris per baris: kategori dari kata kunci, lima indikator (dampak luas, butuh akses admin, data
berisiko, ada tenggat, perlu kunjungan fisik), prioritas berjenjang, dan SLA 30 menit / 3 jam / 8 jam
/ 2 hari kerja. Sebagai lapisan opsional, sebuah flow Langflow memanggil model bahasa untuk menulis
satu paragraf analisis; jika Langflow mati atau gagal, aplikasi tetap berjalan penuh dengan aturan
tetap dan menampilkan status "Mode AI: gagal (pakai aturan tetap)".

## 4. Problem Statement
Keluhan IT di sekolah masuk lewat chat pribadi, lisan di koridor, dan kertas, tanpa format seragam.
Staf IT harus menebak-nebak tingkat urgensi, menanyakan ulang informasi yang sama, dan tidak punya
catatan tiket — sehingga keluhan yang berdampak ke ujian bisa kalah cepat oleh keluhan sepele yang
disampaikan lebih keras. Akibatnya: waktu respons tidak konsisten, pekerjaan berulang, dan tidak ada
bukti untuk evaluasi.

## 5. Target Users
1. Staf IT sekolah (pengguna utama) — menerima keluhan dan butuh keputusan cepat yang konsisten.
2. Guru dan staf administrasi (pelapor) — butuh tahu keluhannya tercatat, prioritasnya, dan apa yang
   harus mereka lakukan sambil menunggu.
3. Kepala sekolah / koordinator (pemantau) — butuh gambaran keluhan dan tenggatnya tanpa bertanya.

## 6. Arsitektur Prompt (Prompt Layering)
- **Layer 1 — Role & Context:** peran senior frontend engineer, konteks sekolah, dua keputusan
  non-negosiasi (aturan tetap sebagai sumber kebenaran; Mode AI hanya tambahan dan wajib punya
  fallback), batas kualitas (tanpa dekorasi, tanpa emoji, setiap state punya empty state).
- **Layer 2 — Task & Requirements:** state machine dua state beserta tabel transisinya, regex
  ekstraksi slot, aturan kategori, lima indikator, urutan prioritas, peta SLA, array langkah per
  kategori, lima baris jejak agent, tata letak dan skala tipografi, seluruh teks UI verbatim, aturan
  penyimpanan, dan lima contoh uji (E1–E5).
- **Layer 3 — Constraints & Output:** satu file, vanilla JS tanpa library, larangan (gradient, emoji,
  innerHTML untuk teks pengguna, console.log), design token hex, aksesibilitas, sepuluh edge case,
  Mode AI opsional dengan fallback, sepuluh acceptance test (T1–T10), dan deliverable yang harus
  dilaporkan (path, ukuran, PASS/FAIL).

## 7. Iterasi Prompt (Targeted Refinement)
1. **Ronde 1** — tiga layer dikirim berurutan; hasil: aplikasi berjalan, tetapi kepadatan dan
   transisi state masih longgar.
2. **Ronde 2 (revisi Layer 3)** — meter prioritas diberi animasi 200 ms, jejak agent muncul bertahap
   320 ms, tinggi panel dikunci 148/232 px agar kanan tidak melompat, bubble 120 ms dengan
   `prefers-reduced-motion`, umpan balik "Tersalin" 1,2 detik.
3. **Ronde 3 (revisi Layer 2)** — satu aturan produk ditambahkan: keluhan berprioritas **Kritis tidak
   boleh ditahan pertanyaan klarifikasi**, karena keluhan ujian harus langsung menjadi tiket.
4. **Ronde 4 (revisi Layer 3, integrasi)** — Mode AI diarahkan ke endpoint Langflow, bukan API
   OpenAI-compatible, dengan timeout 12 detik dan fallback ke aturan tetap.
5. **Ronde 5 (revisi Layer 2, fitur)** — riwayat tiket + detail, status tiket (Baru/Dikerjakan/
   Selesai), statistik sesi, ekspor CSV, serta perbaikan bug regex "lan" pada kata "hilang"
   (ditemukan unit test).
6. **Ronde 6 (revisi Layer 3, stack & mutu)** — migrasi ke Vite + React + TypeScript; mesin aturan
   jadi modul murni dengan 30 unit test, 23 e2e Playwright, 5 tes Mode AI, ESLint, dan CI/CD ke
   GitHub Pages.

Setiap ronde menyentuh satu layer saja; Layer 1 tidak pernah diubah setelah dikunci (hanya ditambah
blok STACK CONSTRAINT saat migrasi ronde 6).

## 8. Screenshot yang harus dilampirkan (ambil sendiri di IBM Bob)
1. Screenshot prompt Layer 1, 2, 3 terkirim di panel Bob (3 gambar).
2. Screenshot ronde revisi (before/after) — bukti targeted refinement (2 gambar).
3. Screenshot Playground / hasil pengujian agent: tiket terbit dengan kategori, prioritas, SLA, langkah.
4. Screenshot layar utama IBM Bob (bukti eksplorasi) — tanpa data sensitif, tanpa API key.
5. Screenshot Langflow flow "Triage IT Analyst" saat berjalan (bonus, menunjukkan integrasi).

## 9. Link Project
Repo GitHub publik berisi: `01`–`06` (bahan prompt), `index.html`, `README.md`, `00-KONTEKS.md`,
dan folder `screenshots/`. Pastikan access "Public", bukan private.

## 10. Potensi Pengembangan Lanjutan (opsional)
Ekspor tiket ke Google Sheets/Slack, riwayat tiket per ruangan, antrean penugasan antar staf IT,
dan evaluasi akurasi triage dengan data keluhan satu semester.
