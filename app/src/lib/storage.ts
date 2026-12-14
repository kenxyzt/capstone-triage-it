import type { Ticket } from "../engine/triage";

export interface Pesan {
  id: string;
  siapa: "agent" | "user" | "ai";
  teks: string;
}

export interface KonfigAi {
  url: string;
  flowId: string;
}

export interface Snapshot {
  pesan: Pesan[];
  tiket: Ticket | null;
  riwayat: Ticket[];
  counter: number;
  aiMode: boolean;
  ai: KonfigAi;
}

export const KUNCI = "helpdesk-triage-v2";
export const KUNCI_V1 = "helpdesk-triage-v1";
export const VERSI_BACKUP = 2;

export const AI_DEFAULT: KonfigAi = {
  url: "http://127.0.0.1:7860",
  flowId: "2feb57dd-8912-4fca-b7f0-be9fbcd837e3",
};

export const SAPAAN =
  "Selamat datang. Tulis keluhan IT yang masuk — saya akan menanyakan detail yang kurang, lalu menerbitkan tiket.";

export function snapshotAwal(): Snapshot {
  return {
    pesan: [{ id: "sapa", siapa: "agent", teks: SAPAAN }],
    tiket: null,
    riwayat: [],
    counter: 0,
    aiMode: false,
    ai: { ...AI_DEFAULT },
  };
}

/** Rapikan tiket dari data lama/backup: isi field yang hilang dengan nilai aman. */
export function normalTiket(nilai: unknown): Ticket | null {
  if (!nilai || typeof nilai !== "object") return null;
  const t = nilai as Record<string, unknown>;
  if (typeof t.id !== "string" || typeof t.kategori !== "string") return null;
  return {
    id: t.id,
    kategori: t.kategori as Ticket["kategori"],
    prioritas: (t.prioritas as Ticket["prioritas"]) ?? "Rendah",
    sla: typeof t.sla === "string" ? t.sla : "2 hari kerja",
    lokasi: typeof t.lokasi === "string" ? t.lokasi : "lokasi belum disebut",
    gejala: typeof t.gejala === "string" ? t.gejala : "",
    indikator: Array.isArray(t.indikator) ? (t.indikator as string[]) : [],
    langkah: Array.isArray(t.langkah) ? (t.langkah as string[]) : [],
    dibuat: typeof t.dibuat === "string" ? t.dibuat : new Date().toISOString(),
    status: (t.status as Ticket["status"]) ?? "Baru",
  };
}

/** Migrasi snapshot v1 (satu-file HTML, kunci helpdesk-triage-v1) ke bentuk v2. */
export function migrasiV1(mentah: string): Snapshot | null {
  try {
    const d = JSON.parse(mentah) as Record<string, unknown>;
    const awal = snapshotAwal();

    const sumber = Array.isArray(d.msgs) ? d.msgs : Array.isArray(d.pesan) ? d.pesan : [];
    const pesanMentah = sumber as Array<Record<string, unknown>>;
    const pesan: Pesan[] = pesanMentah
      .filter((m) => typeof (m.text ?? m.teks) === "string")
      .map((m, i) => {
        const who = String(m.siapa ?? m.who ?? "agent");
        return {
          id: `v1-${i}`,
          siapa: (who === "user" ? "user" : who === "ai" ? "ai" : "agent") as Pesan["siapa"],
          teks: String(m.teks ?? m.text ?? ""),
        };
      });

    const tiket = normalTiket(d.tiket ?? d.ticket ?? null);
    const counter = typeof d.counter === "number" && d.counter >= 0 ? Math.floor(d.counter) : 0;

    return {
      ...awal,
      pesan: pesan.length ? pesan : awal.pesan,
      tiket,
      riwayat: [],
      counter,
      aiMode: Boolean(d.aiMode),
    };
  } catch {
    return null;
  }
}

export function muat(): Snapshot {
  try {
    const mentah = localStorage.getItem(KUNCI);
    if (mentah) {
      const data = JSON.parse(mentah) as Partial<Snapshot>;
      const awal = snapshotAwal();
      return {
        ...awal,
        ...data,
        ai: { ...awal.ai, ...(data.ai ?? {}) },
        pesan: Array.isArray(data.pesan) && data.pesan.length ? data.pesan : awal.pesan,
        riwayat: Array.isArray(data.riwayat) ? data.riwayat : [],
      };
    }

    const lama = localStorage.getItem(KUNCI_V1);
    if (lama) {
      const mig = migrasiV1(lama);
      if (mig) {
        simpan(mig);
        localStorage.removeItem(KUNCI_V1);
        return mig;
      }
    }
    return snapshotAwal();
  } catch {
    return snapshotAwal();
  }
}

export function simpan(s: Snapshot): void {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(s));
  } catch {
    /* penyimpanan penuh atau mode privat: aplikasi tetap jalan */
  }
}

export function hapus(): void {
  try {
    localStorage.removeItem(KUNCI);
  } catch {
    /* abaikan */
  }
}

/** Backup seluruh state ke teks JSON (untuk pindah perangkat / arsip). */
export function eksporJson(s: Snapshot): string {
  return JSON.stringify({ versi: VERSI_BACKUP, diekspor: new Date().toISOString(), ...s }, null, 2);
}

function teksAtau(nilai: unknown, cadangan: string): string {
  return typeof nilai === "string" ? nilai : cadangan;
}

/** Pulihkan state dari teks JSON hasil ekspor. Mengembalikan null kalau bentuknya tidak dikenal. */
export function imporJson(teks: string): Snapshot | null {
  try {
    const d = JSON.parse(teks) as Record<string, unknown>;
    if (!d || typeof d !== "object") return null;
    if (!Array.isArray(d.pesan) && !Array.isArray(d.riwayat) && d.tiket === undefined) return null;

    const awal = snapshotAwal();
    const pesan = (Array.isArray(d.pesan) ? d.pesan : []) as Array<Record<string, unknown>>;
    const bersihPesan: Pesan[] = pesan
      .filter((m) => typeof m?.teks === "string")
      .map((m, i) => ({
        id: typeof m.id === "string" ? m.id : `imp-${i}`,
        siapa: (m.siapa === "user" || m.siapa === "ai" ? m.siapa : "agent") as Pesan["siapa"],
        teks: String(m.teks),
      }));

    const riwayat = (Array.isArray(d.riwayat) ? d.riwayat : [])
      .map(normalTiket)
      .filter((t): t is Ticket => t !== null);

    const ai = (d.ai && typeof d.ai === "object" ? d.ai : {}) as Record<string, unknown>;

    return {
      ...awal,
      pesan: bersihPesan.length ? bersihPesan : awal.pesan,
      tiket: normalTiket(d.tiket),
      riwayat,
      counter: typeof d.counter === "number" && d.counter >= 0 ? Math.floor(d.counter) : 0,
      aiMode: Boolean(d.aiMode),
      ai: {
        url: teksAtau(ai.url, awal.ai.url),
        flowId: teksAtau(ai.flowId, awal.ai.flowId),
      },
    };
  } catch {
    return null;
  }
}
