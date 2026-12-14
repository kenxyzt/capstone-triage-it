import { describe, expect, it } from "vitest";
import {
  eksporJson,
  hapus,
  imporJson,
  migrasiV1,
  muat,
  normalTiket,
  simpan,
  snapshotAwal,
  VERSI_BACKUP,
  type Snapshot,
} from "./storage";
import type { Ticket } from "../engine/triage";

const tiket: Ticket = {
  id: "TKT-20261214-001",
  kategori: "Perangkat Cetak",
  prioritas: "Tinggi",
  sla: "3 jam kerja",
  lokasi: "Lab 2",
  gejala: "Printer lab 2 gak mau nyetak",
  indikator: ["Dampak luas"],
  langkah: ["Cek antrean cetak"],
  dibuat: "2026-12-14T09:00:00.000Z",
  status: "Baru",
};

describe("normalTiket", () => {
  it("mengembalikan null untuk data yang bukan tiket", () => {
    expect(normalTiket(null)).toBeNull();
    expect(normalTiket({})).toBeNull();
    expect(normalTiket("teks")).toBeNull();
  });
  it("mengisi field yang hilang dengan default aman", () => {
    const t = normalTiket({ id: "TKT-20261214-009", kategori: "Jaringan" });
    expect(t).not.toBeNull();
    expect(t?.status).toBe("Baru");
    expect(t?.prioritas).toBe("Rendah");
    expect(t?.langkah).toEqual([]);
  });
});

describe("migrasiV1", () => {
  const v1 = JSON.stringify({
    msgs: [
      { who: "agent", text: "Selamat datang" },
      { who: "user", text: "printer lab 2 rusak" },
    ],
    ticket: { ...tiket, status: undefined },
    counter: 1,
    aiMode: false,
  });

  it("memetakan pesan v1 (who/text) ke v2 (siapa/teks)", () => {
    const hasil = migrasiV1(v1);
    expect(hasil?.pesan).toHaveLength(2);
    expect(hasil?.pesan[1]).toMatchObject({ siapa: "user", teks: "printer lab 2 rusak" });
  });

  it("mempertahankan tiket, counter, dan memberi status default", () => {
    const hasil = migrasiV1(v1);
    expect(hasil?.tiket?.id).toBe(tiket.id);
    expect(hasil?.tiket?.status).toBe("Baru");
    expect(hasil?.counter).toBe(1);
    expect(hasil?.riwayat).toEqual([]);
  });

  it("mengembalikan null untuk JSON rusak", () => {
    expect(migrasiV1("{bukan json")).toBeNull();
  });
});

describe("ekspor / impor JSON", () => {
  function snapshotContoh(): Snapshot {
    return {
      ...snapshotAwal(),
      tiket,
      riwayat: [{ ...tiket, id: "TKT-20261214-002", status: "Selesai" }],
      counter: 2,
      aiMode: true,
    };
  }

  it("ekspor menghasilkan JSON dengan versi backup", () => {
    const teks = eksporJson(snapshotContoh());
    const d = JSON.parse(teks) as Record<string, unknown>;
    expect(d.versi).toBe(VERSI_BACKUP);
    expect(teks).toContain("TKT-20261214-001");
  });

  it("impor mengembalikan snapshot yang setara", () => {
    const asal = snapshotContoh();
    const hasil = imporJson(eksporJson(asal));
    expect(hasil?.tiket?.id).toBe(asal.tiket?.id);
    expect(hasil?.riwayat).toHaveLength(1);
    expect(hasil?.counter).toBe(2);
    expect(hasil?.aiMode).toBe(true);
  });

  it("impor menolak teks acak dan JSON asing", () => {
    expect(imporJson("halo")).toBeNull();
    expect(imporJson('{"foo":1}')).toBeNull();
  });

  it("impor membuang tiket riwayat yang rusak tanpa gagal", () => {
    const hasil = imporJson(
      JSON.stringify({ pesan: [], riwayat: [{ id: "rusak" }, tiket], counter: 1 }),
    );
    expect(hasil?.riwayat).toHaveLength(1);
    expect(hasil?.riwayat[0].id).toBe(tiket.id);
  });
});

describe("muat / simpan / hapus (localStorage)", () => {
  function pasangLocalStorage(awal: Record<string, string> = {}) {
    const isi = new Map<string, string>(Object.entries(awal));
    const ls: Storage = {
      get length() {
        return isi.size;
      },
      clear: () => isi.clear(),
      getItem: (k) => (isi.has(k) ? (isi.get(k) as string) : null),
      key: (i) => [...isi.keys()][i] ?? null,
      removeItem: (k) => void isi.delete(k),
      setItem: (k, v) => void isi.set(k, String(v)),
    };
    Object.defineProperty(globalThis, "localStorage", { value: ls, configurable: true });
    return isi;
  }

  it("muat tanpa data mengembalikan snapshot awal", () => {
    pasangLocalStorage();
    const s = muat();
    expect(s.tiket).toBeNull();
    expect(s.riwayat).toEqual([]);
    expect(s.pesan).toHaveLength(1);
  });

  it("simpan lalu muat mengembalikan state yang sama", () => {
    pasangLocalStorage();
    const asal: Snapshot = { ...snapshotAwal(), tiket, counter: 1, aiMode: true };
    simpan(asal);
    const s = muat();
    expect(s.tiket?.id).toBe(tiket.id);
    expect(s.counter).toBe(1);
    expect(s.aiMode).toBe(true);
  });

  it("muat memigrasi data v1 ke v2 lalu menghapus kunci v1", () => {
    const isi = pasangLocalStorage({
      "helpdesk-triage-v1": JSON.stringify({
        msgs: [{ who: "user", text: "printer rusak" }],
        ticket: tiket,
        counter: 1,
      }),
    });
    const s = muat();
    expect(s.tiket?.id).toBe(tiket.id);
    expect(s.riwayat).toEqual([]);
    expect(isi.has("helpdesk-triage-v1")).toBe(false);
    expect(isi.has("helpdesk-triage-v2")).toBe(true);
  });

  it("hapus menghapus state tersimpan", () => {
    pasangLocalStorage();
    simpan({ ...snapshotAwal(), counter: 3 });
    hapus();
    expect(muat().counter).toBe(0);
  });
});
