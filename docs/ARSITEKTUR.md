# Arsitektur & Aturan Triage

## Alur

```
        ┌──────────────┐
keluhan │  Chat feed   │  satu kotak masuk, Enter kirim
        └──────┬───────┘
               ▼
        ┌──────────────┐   regex: objek, gejala, lokasi, waktu
        │ Ekstraksi    │   (tanpa LLM, tanpa tebak-tebakan)
        └──────┬───────┘
               ▼
        ┌──────────────┐   prioritas dihitung LEBIH DULU
        │ Prioritas    │
        └──────┬───────┘
               │ Kritis ──────────────► langsung triage (tanpa pertanyaan)
               ▼ lainnya
        ┌──────────────┐   maks 2 pertanyaan: lokasi → objek
        │ Klarifikasi  │
        └──────┬───────┘
               ▼
        ┌──────────────┐   5 kategori, indikator, SLA, langkah
        │ Triage       │
        └──────┬───────┘
               ▼
        ┌──────────────┐   TKT-YYYYMMDD-NNN, counter persist
        │ Tiket        │
        └──────┬───────┘
               ▼
        ┌──────────────┐   POST /api/v1/run/<flow> (opsional)
        │ Mode AI      │   12 s timeout → gagal = tetap jalan
        └──────────────┘
```

## State machine

| State | Arti | Keluar lewat |
|---|---|---|
| `ASK` | belum ada tiket, boleh bertanya (maks 2) | `onSubmit` |
| `DONE` | tiket sudah terbit untuk keluhan ini | `onNewComplaint`, `onCycleCategory`, `onReset` |

| Event | Kondisi | Aksi | State berikut |
|---|---|---|---|
| `onSubmit` | teks kosong | diabaikan | tetap |
| `onSubmit` | `ASK`, pertanyaan < 2, slot kurang | satu pertanyaan | `ASK` |
| `onSubmit` | selain itu | triage + tiket + analisis | `DONE` |
| `onNewComplaint` | tiket ada | simpan tiket lama, reset slot & jejak | `ASK` → evaluasi |
| `onCycleCategory` | tiket ada | kategori maju, langkah berubah, audit | tetap |
| `onCycleCategory` | tiket tidak ada | tombol tidak dirender | — |
| `onReset` | kapan pun | hapus localStorage, muat ulang | `ASK` |

## Kategori (first match)

| Kategori | Kata kunci |
|---|---|
| Perangkat Cetak | printer, cetak, print, tinta, toner, scanner |
| Akun & Akses | akun, login, password, sandi, email, akses |
| Jaringan | wifi, jaringan, internet, lan, koneksi, putus |
| Data & Backup | file, hilang, rapor, data, backup, terhapus |
| Lain-lain | tidak ada yang cocok |

## Indikator (5 chip)

| Indikator | Regex |
|---|---|
| Dampak luas | lab, aula, ruang guru, seluruh, semua |
| Butuh akses admin | admin, server, akun, password, sandi |
| Data berisiko | rapor, nilai, file, data, backup, hilang |
| Ada tenggat | ujian, asesmen, besok, sekarang, segera |
| Perlu kunjungan fisik | printer, cetak, proyektor, kabel, perangkat |

## Prioritas & SLA

| Urutan | Prioritas | Syarat | SLA |
|---|---|---|---|
| 1 | Kritis | mengandung ujian / asesmen | 30 menit |
| 2 | Tinggi | dampak luas **atau** butuh akses admin **atau** ada tenggat | 3 jam kerja |
| 3 | Sedang | gak bisa / tidak bisa / mati / error / putus / gagal | 8 jam kerja |
| 4 | Rendah | selain itu | 2 hari kerja |

**Aturan khusus:** jika hasil perhitungan = Kritis, agent **tidak boleh** mengajukan pertanyaan
klarifikasi. Keluhan mendesak tidak ditahan.

## Format tiket

```
TKT-YYYYMMDD-NNN      counter persist di localStorage, tidak reset oleh reload
Prioritas / SLA / Lokasi / Gejala (maks 160 karakter) / Langkah (maks 4)
```

## Mode AI (opsional)

1. Default **mati**. Tidak ada permintaan jaringan sampai dinyalakan.
2. Kalau aktif: `POST {url}/api/v1/run/{flowId}?stream=false` dengan `input_value` berisi keluhan +
   kategori + prioritas.
3. Jawaban diambil dari `outputs[0].outputs[0].results.message.text`, dipotong 400 karakter.
4. Timeout 12 detik. Gagal → footer `Mode AI: gagal (pakai aturan tetap)`, tanpa bubble AI.
5. Tiket **tidak pernah** diblokir oleh panggilan ini.
