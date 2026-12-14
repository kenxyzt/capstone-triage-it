import { describe, expect, it } from "vitest";
import {
  bolehBertanya,
  buatIdTicket,
  hitungStatistik,
  indikatorDari,
  kategoriBerikutnya,
  kategoriDari,
  keCsv,
  LANGKAH,
  lokasiDari,
  pertanyaanBerikutnya,
  prioritasDari,
  saringTiket,
  SLA,
  slotDari,
  susunTicket,
  type Ticket,
} from "./triage";

const TANGGAL = new Date("2026-12-14T09:00:00+07:00");

function ticket(teks: string, counter = 1): Ticket {
  return susunTicket(teks, counter, TANGGAL);
}

describe("klasifikasi kategori", () => {
  it("printer → Perangkat Cetak", () => {
    expect(ticket("Printer lab 2 gak mau nyetak, lampu kuning kedip").kategori).toBe(
      "Perangkat Cetak",
    );
  });
  it("akun → Akun & Akses", () => {
    expect(kategoriDari("Akun email guru baru belum bisa login")).toBe("Akun & Akses");
  });
  it("wifi → Jaringan", () => {
    expect(kategoriDari("wifi lemot")).toBe("Jaringan");
  });
  it("file → Data & Backup", () => {
    expect(kategoriDari("file rapor hilang setelah listrik mati")).toBe("Data & Backup");
  });
  it("tanpa kata kunci → Lain-lain", () => {
    expect(kategoriDari("halo")).toBe("Lain-lain");
  });
  it("regresi: kata 'hilang' tidak boleh dianggap jaringan (bug 'lan')", () => {
    expect(kategoriDari("hilang semua file rapor")).toBe("Data & Backup");
  });
  it("regresi: LAN sebagai kata utuh tetap Jaringan", () => {
    expect(kategoriDari("kabel LAN di ruang guru putus")).toBe("Jaringan");
  });
});

describe("indikator", () => {
  it("chip printer menyalakan Dampak luas & Perlu kunjungan fisik", () => {
    const ind = indikatorDari("Printer lab 2 gak mau nyetak, lampu kuning kedip");
    expect(ind).toEqual(expect.arrayContaining(["Dampak luas", "Perlu kunjungan fisik"]));
  });
  it("wifi lemot tanpa kata kunci luas → tidak ada indikator", () => {
    expect(indikatorDari("wifi lemot")).toEqual([]);
  });
});

describe("prioritas & SLA", () => {
  it("E1 printer: Tinggi / 3 jam kerja", () => {
    const t = ticket("Printer lab 2 gak mau nyetak, lampu kuning kedip");
    expect(t.prioritas).toBe("Tinggi");
    expect(t.sla).toBe("3 jam kerja");
  });
  it("E2 akun: Tinggi karena butuh akses admin", () => {
    expect(ticket("Akun email guru baru belum bisa login").prioritas).toBe("Tinggi");
  });
  it("E3 ujian: Kritis / 30 menit", () => {
    const t = ticket("ujian sebentar lagi tapi wifi mati semua");
    expect(t.prioritas).toBe("Kritis");
    expect(t.sla).toBe("30 menit");
  });
  it("E4 halo: Rendah / 2 hari kerja", () => {
    const t = ticket("halo");
    expect(t.prioritas).toBe("Rendah");
    expect(t.sla).toBe("2 hari kerja");
  });
  it("E5 wifi lemot: Jaringan / Rendah", () => {
    const t = ticket("wifi lemot");
    expect(t.kategori).toBe("Jaringan");
    expect(t.prioritas).toBe("Rendah");
  });
  it("urutan prioritas: tenggat menang atas gejala biasa", () => {
    expect(
      prioritasDari(
        "printer error, besok dipakai ujian",
        indikatorDari("printer error, besok dipakai ujian"),
      ),
    ).toBe("Kritis");
  });
  it("peta SLA lengkap", () => {
    expect(SLA).toEqual({
      Kritis: "30 menit",
      Tinggi: "3 jam kerja",
      Sedang: "8 jam kerja",
      Rendah: "2 hari kerja",
    });
  });
});

describe("aturan Kritis tanpa klarifikasi", () => {
  it("prioritas Kritis tidak boleh mengajukan pertanyaan", () => {
    const t = ticket("ujian sebentar lagi tapi wifi mati semua");
    expect(bolehBertanya(t.prioritas)).toBe(false);
  });
  it("prioritas Tinggi tetap boleh bertanya", () => {
    expect(bolehBertanya("Tinggi")).toBe(true);
  });
});

describe("pertanyaan klarifikasi", () => {
  it("lokasi belum disebut → tanya lokasi dulu", () => {
    const slot = slotDari("Akun email guru baru belum bisa login");
    expect(pertanyaanBerikutnya(slot, [])?.id).toBe("q_lokasi");
  });
  it("sudah menyebut lab 2 → tidak ditanya lokasi lagi", () => {
    const slot = slotDari("Printer lab 2 gak mau nyetak");
    expect(slot.lokasi).toBe("Lab 2");
    expect(pertanyaanBerikutnya(slot, [])).toBeNull();
  });
  it("maksimal dua pertanyaan", () => {
    const slot = slotDari("halo");
    expect(pertanyaanBerikutnya(slot, ["q_lokasi", "q_objek"])).toBeNull();
  });
});

describe("tiket", () => {
  it("id berformat TKT-YYYYMMDD-NNN dan zero padded", () => {
    expect(ticket("wifi mati", 1).id).toBe("TKT-20261214-001");
    expect(buatIdTicket(12, TANGGAL)).toBe("TKT-20261214-012");
    expect(ticket("wifi mati", 7).id).toMatch(/^TKT-\d{8}-\d{3}$/);
  });
  it("gejala dipotong 160 karakter + elipsis", () => {
    const panjang = "printer ".repeat(40);
    const t = ticket(panjang);
    expect(t.gejala.length).toBeLessThanOrEqual(161);
    expect(t.gejala.endsWith("…")).toBe(true);
  });
  it("tiket baru berstatus Baru", () => {
    expect(ticket("wifi mati").status).toBe("Baru");
  });
  it("langkah tiap kategori maksimal empat dan tidak kosong", () => {
    for (const langkah of Object.values(LANGKAH)) {
      expect(langkah.length).toBeGreaterThan(0);
      expect(langkah.length).toBeLessThanOrEqual(4);
    }
  });
  it("lokasi dinormalisasi jadi Title Case", () => {
    expect(lokasiDari("wifi mati di ruang guru sejak pagi")).toBe("Ruang Guru");
  });
});

describe("koreksi kategori", () => {
  it("maju satu langkah dan kembali ke awal setelah Lain-lain", () => {
    expect(kategoriBerikutnya("Jaringan")).toBe("Data & Backup");
    expect(kategoriBerikutnya("Lain-lain")).toBe("Perangkat Cetak");
  });
});

describe("statistik & ekspor", () => {
  const riwayat: Ticket[] = [
    { ...ticket("Printer lab 2 gak mau nyetak", 1) },
    { ...ticket("ujian sebentar lagi tapi wifi mati semua", 2) },
  ];
  const aktif: Ticket = {
    ...ticket("Akun email guru baru belum bisa login", 3),
    status: "Selesai",
  };

  it("menghitung total, kritis, dan status", () => {
    const s = hitungStatistik(riwayat, aktif);
    expect(s.total).toBe(3);
    expect(s.kritis).toBe(1);
    expect(s.selesai).toBe(1);
    expect(s.baru).toBe(2);
  });

  it("per kategori urut sesuai urutan baku", () => {
    const s = hitungStatistik(riwayat, aktif);
    expect(s.perKategori.map((k) => k.kategori)).toEqual([
      "Perangkat Cetak",
      "Akun & Akses",
      "Jaringan",
    ]);
  });

  it("CSV punya header dan meng-escape tanda kutip", () => {
    const csv = keCsv([], { ...ticket('printer "A" rusak', 1) });
    const baris = csv.split("\n");
    expect(baris[0]).toContain("kategori");
    expect(baris[1]).toContain('""A""');
  });
});

describe("saringTiket (panel riwayat)", () => {
  const daftar: Ticket[] = [
    { ...ticket("Printer lab 2 gak mau nyetak", 1), status: "Selesai" },
    { ...ticket("ujian sebentar lagi tapi wifi mati semua", 2), status: "Dikerjakan" },
    { ...ticket("Akun email guru baru belum bisa login", 3) },
  ];

  it("tanpa filter mengembalikan semua tiket", () => {
    expect(saringTiket(daftar, {})).toHaveLength(3);
  });

  it("filter kata kunci mencocokkan id, gejala, kategori, lokasi (case-insensitive)", () => {
    expect(saringTiket(daftar, { teks: "PRINTER" })).toHaveLength(1);
    expect(saringTiket(daftar, { teks: "tkt-20261214-002" })).toHaveLength(1);
    expect(saringTiket(daftar, { teks: "lab 2" })).toHaveLength(1);
  });

  it("filter kategori, prioritas, dan status bisa digabung", () => {
    expect(saringTiket(daftar, { kategori: "Jaringan" })).toHaveLength(1);
    expect(saringTiket(daftar, { prioritas: "Kritis" })).toHaveLength(1);
    expect(saringTiket(daftar, { status: "Selesai" })).toHaveLength(1);
    expect(saringTiket(daftar, { kategori: "Jaringan", status: "Selesai" })).toHaveLength(0);
  });

  it("kata kunci tanpa hasil mengembalikan daftar kosong", () => {
    expect(saringTiket(daftar, { teks: "tidak ada" })).toEqual([]);
  });
});
