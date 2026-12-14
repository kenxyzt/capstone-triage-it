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

export function muat(): Snapshot {
  try {
    const mentah = localStorage.getItem(KUNCI);
    if (!mentah) return snapshotAwal();
    const data = JSON.parse(mentah) as Partial<Snapshot>;
    const awal = snapshotAwal();
    return {
      ...awal,
      ...data,
      ai: { ...awal.ai, ...(data.ai ?? {}) },
      pesan: Array.isArray(data.pesan) && data.pesan.length ? data.pesan : awal.pesan,
      riwayat: Array.isArray(data.riwayat) ? data.riwayat : [],
    };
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
