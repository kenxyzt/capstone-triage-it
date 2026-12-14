import type { KonfigAi } from "./storage";
import type { Ticket } from "../engine/triage";

/**
 * Mode AI: minta satu paragraf analisis ke flow Langflow.
 * Tidak pernah melempar error ke pemanggil — kegagalan dikembalikan sebagai null supaya
 * aplikasi tetap memakai aturan tetap.
 */
export async function mintaAnalisis(tiket: Ticket, konfig: KonfigAi): Promise<string | null> {
  const url = konfig.url.replace(/\/+$/, "");
  const endpoint = `${url}/api/v1/run/${konfig.flowId}?stream=false`;
  const inputValue = `Keluhan: ${tiket.gejala}. Kategori: ${tiket.kategori}. Prioritas: ${tiket.prioritas}. SLA: ${tiket.sla}.`;

  const kontrol = new AbortController();
  const timer = setTimeout(() => kontrol.abort(), 12_000);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input_value: inputValue, input_type: "chat", output_type: "chat" }),
      signal: kontrol.signal,
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    const teks = cariTeks(data);
    return teks ? teks.slice(0, 400) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function cariTeks(nilai: unknown): string | null {
  if (Array.isArray(nilai)) {
    for (const item of nilai) {
      const hasil = cariTeks(item);
      if (hasil) return hasil;
    }
    return null;
  }
  if (nilai && typeof nilai === "object") {
    const obj = nilai as Record<string, unknown>;
    const pesan = obj.message;
    if (pesan && typeof pesan === "object") {
      const teks = (pesan as Record<string, unknown>).text;
      if (typeof teks === "string" && teks.trim()) return teks.trim();
    }
    for (const isi of Object.values(obj)) {
      const hasil = cariTeks(isi);
      if (hasil) return hasil;
    }
  }
  return null;
}
