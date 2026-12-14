/**
 * Mesin aturan Triage Keluhan IT.
 *
 * Semua keputusan (kategori, prioritas, SLA, langkah) dihitung di sini dengan aturan tetap —
 * tidak ada model bahasa di jalur ini. Modul ini murni fungsi, tanpa DOM, supaya bisa diuji
 * dengan unit test (lihat triage.test.ts).
 */

export type Kategori =
  "Perangkat Cetak" | "Akun & Akses" | "Jaringan" | "Data & Backup" | "Lain-lain";

export type Prioritas = "Kritis" | "Tinggi" | "Sedang" | "Rendah";
export type Status = "Baru" | "Dikerjakan" | "Selesai";

export interface Ticket {
  id: string;
  kategori: Kategori;
  prioritas: Prioritas;
  sla: string;
  lokasi: string;
  gejala: string;
  indikator: string[];
  langkah: string[];
  dibuat: string; // ISO
  status: Status;
}

export interface Slot {
  objek: boolean;
  gejala: boolean;
  lokasi: string | null;
  waktu: boolean;
}

export type PertanyaanId = "q_lokasi" | "q_objek";

export interface Pertanyaan {
  id: PertanyaanId;
  teks: string;
}

const RE = {
  objek:
    /\b(printer|cetak|print|akun|login|wifi|jaringan|internet|file|proyektor|komputer|laptop|password|sandi)\b/i,
  gejala: /\b(gak|ga|tidak|error|putus|hilang|kedip|mati|lemot|nyangkut|gagal)\b/i,
  lokasi: /\b(lab\s?\d|ruang guru|aula|perpustakaan|kelas\s?\d+|tu|kantor)\b/i,
  waktu: /\b(sejak|pagi|tadi|kemarin|baru|hari ini|barusan)\b/i,
} as const;

export const KATEGORI: ReadonlyArray<{ nama: Kategori; pola: RegExp }> = [
  { nama: "Perangkat Cetak", pola: /printer|cetak|print|tinta|toner|scanner/i },
  { nama: "Akun & Akses", pola: /akun|login|password|sandi|email|akses/i },
  { nama: "Jaringan", pola: /wifi|jaringan|internet|\blan\b|koneksi|putus/i },
  { nama: "Data & Backup", pola: /file|hilang|rapor|data|backup|terhapus/i },
];

export const INDIKATOR: ReadonlyArray<{ nama: string; pola: RegExp }> = [
  { nama: "Dampak luas", pola: /(lab|aula|ruang guru|seluruh|semua)/i },
  { nama: "Butuh akses admin", pola: /(admin|server|akun|password|sandi)/i },
  { nama: "Data berisiko", pola: /(rapor|nilai|file|data|backup|hilang)/i },
  { nama: "Ada tenggat", pola: /(ujian|asesmen|besok|sekarang|segera)/i },
  { nama: "Perlu kunjungan fisik", pola: /(printer|cetak|proyektor|kabel|perangkat)/i },
];

export const SLA: Record<Prioritas, string> = {
  Kritis: "30 menit",
  Tinggi: "3 jam kerja",
  Sedang: "8 jam kerja",
  Rendah: "2 hari kerja",
};

export const LANGKAH: Record<Kategori, string[]> = {
  "Perangkat Cetak": [
    "Cek antrean cetak di komputer pengirim",
    "Matikan printer, cabut daya 30 detik, nyalakan ulang",
    "Cek tinta/toner dan tumpukan kertas",
    "Eskalasi ke vendor dengan nomor tiket bila tetap gagal",
  ],
  "Akun & Akses": [
    "Pastikan akun terdaftar di direktori sekolah",
    "Reset kata sandi lewat panel admin",
    "Minta pengguna login ulang dan uji satu email",
    "Catat perubahan pada log akses",
  ],
  Jaringan: [
    "Cek status lampu access point di ruang terkait",
    "Uji koneksi dari perangkat lain di ruang yang sama",
    "Restart access point / switch port terkait",
    "Jika meluas, eskalasi ke ISP dengan nomor tiket",
  ],
  "Data & Backup": [
    "Hentikan penulisan data pada perangkat terkait",
    "Cek versi backup terakhir",
    "Lakukan pemulihan ke folder sementara",
    "Verifikasi file bersama pengguna sebelum menimpa",
  ],
  "Lain-lain": [
    "Kumpulkan detail tambahan dari pelapor",
    "Tentukan kategori ulang bersama koordinator",
    "Jadwalkan pengecekan langsung",
  ],
};

const PERTANYAAN: Record<PertanyaanId, string> = {
  q_lokasi: "Di ruangan mana keluhan ini terjadi, dan sejak kapan mulai bermasalah?",
  q_objek: "Perangkat atau layanan mana yang terdampak: printer, akun, jaringan, atau file?",
};

/** Urutan kategori untuk tombol "Koreksi kategori". */
export const URUTAN_KATEGORI: Kategori[] = [
  "Perangkat Cetak",
  "Akun & Akses",
  "Jaringan",
  "Data & Backup",
  "Lain-lain",
];

export function rapikan(teks: string): string {
  return teks.replace(/\s+/g, " ").trim();
}

export function kategoriDari(teks: string): Kategori {
  const cocok = KATEGORI.find((k) => k.pola.test(teks));
  return cocok ? cocok.nama : "Lain-lain";
}

export function indikatorDari(teks: string): string[] {
  return INDIKATOR.filter((i) => i.pola.test(teks)).map((i) => i.nama);
}

/**
 * Prioritas dihitung berurutan. Aturan produk: bila hasilnya "Kritis", agent berhenti
 * menghitung dan langsung menerbitkan tiket — keluhan mendesak tidak boleh ditahan pertanyaan.
 */
export function prioritasDari(teks: string, indikator: string[]): Prioritas {
  if (/ujian|asesmen/i.test(teks)) return "Kritis";
  if (
    indikator.includes("Dampak luas") ||
    indikator.includes("Butuh akses admin") ||
    indikator.includes("Ada tenggat")
  ) {
    return "Tinggi";
  }
  if (/gak bisa|tidak bisa|mati|error|putus|gagal/i.test(teks)) return "Sedang";
  return "Rendah";
}

export function lokasiDari(teks: string): string | null {
  const cocok = teks.match(RE.lokasi);
  if (!cocok) return null;
  return rapikan(cocok[0]).replace(/\b\w/g, (c) => c.toUpperCase());
}

export function slotDari(teks: string): Slot {
  return {
    objek: RE.objek.test(teks),
    gejala: RE.gejala.test(teks),
    lokasi: lokasiDari(teks),
    waktu: RE.waktu.test(teks),
  };
}

/** Kebijakan produk: keluhan Kritis tidak boleh ditahan pertanyaan klarifikasi. */
export function bolehBertanya(prioritas: Prioritas): boolean {
  return prioritas !== "Kritis";
}

/** Pertanyaan berikutnya yang layak diajukan, atau null bila informasi sudah cukup. */
export function pertanyaanBerikutnya(slot: Slot, sudahDitanya: PertanyaanId[]): Pertanyaan | null {
  if (sudahDitanya.length >= 2) return null;
  if (!slot.lokasi && !sudahDitanya.includes("q_lokasi")) {
    return { id: "q_lokasi", teks: PERTANYAAN.q_lokasi };
  }
  if (!slot.objek && !sudahDitanya.includes("q_objek")) {
    return { id: "q_objek", teks: PERTANYAAN.q_objek };
  }
  return null;
}

export function potongGejala(teks: string, maks = 160): string {
  const bersih = rapikan(teks);
  return bersih.length > maks ? `${bersih.slice(0, maks)}…` : bersih;
}

export function buatIdTicket(counter: number, tanggal: Date): string {
  const y = tanggal.getFullYear();
  const m = String(tanggal.getMonth() + 1).padStart(2, "0");
  const d = String(tanggal.getDate()).padStart(2, "0");
  return `TKT-${y}${m}${d}-${String(counter).padStart(3, "0")}`;
}

export function susunTicket(teks: string, counter: number, sekarang = new Date()): Ticket {
  const kategori = kategoriDari(teks);
  const indikator = indikatorDari(teks);
  const prioritas = prioritasDari(teks, indikator);
  return {
    id: buatIdTicket(counter, sekarang),
    kategori,
    prioritas,
    sla: SLA[prioritas],
    lokasi: lokasiDari(teks) ?? "lokasi belum disebut",
    gejala: potongGejala(teks),
    indikator,
    langkah: [...LANGKAH[kategori]],
    dibuat: sekarang.toISOString(),
    status: "Baru",
  };
}

export function kategoriBerikutnya(kategori: Kategori): Kategori {
  const i = URUTAN_KATEGORI.indexOf(kategori);
  return URUTAN_KATEGORI[(i + 1) % URUTAN_KATEGORI.length];
}

export function alasanPrioritas(indikator: string[]): string {
  const relevan = indikator.filter((i) =>
    ["Dampak luas", "Butuh akses admin", "Ada tenggat"].includes(i),
  );
  if (relevan.length === 0) return "dampaknya terbatas";
  return relevan.map((i) => i.toLowerCase()).join(", ");
}

export interface Statistik {
  total: number;
  kritis: number;
  selesai: number;
  dikerjakan: number;
  baru: number;
  perKategori: Array<{ kategori: Kategori; jumlah: number }>;
}

export function hitungStatistik(riwayat: Ticket[], aktif: Ticket | null): Statistik {
  const semua = aktif ? [...riwayat, aktif] : riwayat;
  const perKategori = URUTAN_KATEGORI.map((k) => ({
    kategori: k,
    jumlah: semua.filter((t) => t.kategori === k).length,
  })).filter((x) => x.jumlah > 0);

  return {
    total: semua.length,
    kritis: semua.filter((t) => t.prioritas === "Kritis").length,
    selesai: semua.filter((t) => t.status === "Selesai").length,
    dikerjakan: semua.filter((t) => t.status === "Dikerjakan").length,
    baru: semua.filter((t) => t.status === "Baru").length,
    perKategori,
  };
}

const HEADER_CSV = [
  "id",
  "dibuat",
  "status",
  "kategori",
  "prioritas",
  "sla",
  "lokasi",
  "gejala",
  "indikator",
  "langkah",
];

function sel(nilai: string): string {
  return `"${nilai.replace(/"/g, '""')}"`;
}

export function keCsv(riwayat: Ticket[], aktif: Ticket | null): string {
  const semua = aktif ? [...riwayat, aktif] : riwayat;
  const baris = semua.map((t) =>
    [
      t.id,
      t.dibuat,
      t.status,
      t.kategori,
      t.prioritas,
      t.sla,
      t.lokasi,
      t.gejala,
      t.indikator.join("; "),
      t.langkah.join(" → "),
    ]
      .map(sel)
      .join(","),
  );
  return [HEADER_CSV.join(","), ...baris].join("\n");
}

export interface FilterTiket {
  teks?: string;
  kategori?: Kategori | "";
  prioritas?: Prioritas | "";
  status?: Status | "";
}

/** Saring daftar tiket untuk panel riwayat: kata kunci + kategori + prioritas + status. */
export function saringTiket(daftar: Ticket[], f: FilterTiket): Ticket[] {
  const q = (f.teks ?? "").trim().toLowerCase();
  return daftar.filter((t) => {
    if (f.kategori && t.kategori !== f.kategori) return false;
    if (f.prioritas && t.prioritas !== f.prioritas) return false;
    if (f.status && t.status !== f.status) return false;
    if (!q) return true;
    return [t.id, t.gejala, t.kategori, t.lokasi].some((s) => s.toLowerCase().includes(q));
  });
}
