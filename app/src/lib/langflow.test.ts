import { afterEach, describe, expect, it, vi } from "vitest";
import { mintaAnalisis } from "./langflow";
import type { Ticket } from "../engine/triage";

const tiket: Ticket = {
  id: "TKT-20261214-001",
  kategori: "Jaringan",
  prioritas: "Kritis",
  sla: "30 menit",
  lokasi: "Lab 2",
  gejala: "wifi mati",
  indikator: [],
  langkah: [],
  dibuat: "2026-12-14T09:00:00.000Z",
  status: "Baru",
};

const konfig = { url: "http://127.0.0.1:7860/", flowId: "flow-123" };

afterEach(() => vi.unstubAllGlobals());

describe("mintaAnalisis (Langflow client)", () => {
  it("mengembalikan teks jawaban dari struktur outputs Langflow", async () => {
    const fetchPalsu = vi.fn(async () =>
      Response.json({
        outputs: [{ outputs: [{ results: { message: { text: "  Analisis AI singkat.  " } } }] }],
      }),
    );
    vi.stubGlobal("fetch", fetchPalsu);

    const hasil = await mintaAnalisis(tiket, konfig);
    expect(hasil).toBe("Analisis AI singkat.");
    const [url, opsi] = fetchPalsu.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:7860/api/v1/run/flow-123?stream=false");
    const badan = JSON.parse(String(opsi.body)) as Record<string, string>;
    expect(badan.input_value).toContain("Kategori: Jaringan");
    expect(badan.input_value).toContain("Prioritas: Kritis");
  });

  it("mengembalikan null kalau HTTP gagal", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("err", { status: 500 })),
    );
    expect(await mintaAnalisis(tiket, konfig)).toBeNull();
  });

  it("mengembalikan null kalau jaringan error/timeout", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("abort");
      }),
    );
    expect(await mintaAnalisis(tiket, konfig)).toBeNull();
  });

  it("mengembalikan null kalau jawaban tidak memuat message.text", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ outputs: [{ kosong: true }] })),
    );
    expect(await mintaAnalisis(tiket, konfig)).toBeNull();
  });

  it("memotong jawaban pada 400 karakter", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ message: { text: "x".repeat(900) } })),
    );
    const hasil = await mintaAnalisis(tiket, konfig);
    expect(hasil).not.toBeNull();
    expect(hasil?.length).toBe(400);
  });
});
