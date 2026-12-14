import { useEffect, useMemo, useRef, useState } from "react";
import {
  alasanPrioritas,
  bolehBertanya,
  hitungStatistik,
  indikatorDari,
  kategoriBerikutnya,
  keCsv,
  LANGKAH,
  pertanyaanBerikutnya,
  prioritasDari,
  saringTiket,
  slotDari,
  susunTicket,
  URUTAN_KATEGORI,
  type FilterTiket,
  type Status,
  type Ticket,
} from "./engine/triage";
import { mintaAnalisis } from "./lib/langflow";
import {
  AI_DEFAULT,
  eksporJson,
  hapus,
  imporJson,
  muat,
  simpan,
  snapshotAwal,
  type Pesan,
  type Snapshot,
} from "./lib/storage";
import {
  Indicators,
  PriorityMeter,
  Riwayat,
  StatistikPanel,
  TicketCard,
  Trace,
  type BarisJejak,
} from "./components/Panels";

const CHIP = [
  "Printer lab 2 gak mau nyetak, lampu kuning kedip",
  "Akun email guru baru belum bisa login",
  "Wifi di ruang guru putus-nyambung sejak pagi",
  "File rapor hilang setelah listrik mati",
];

let urut = 0;
function idBaru(): string {
  urut += 1;
  return `m${Date.now()}-${urut}`;
}

function jamSekarang(): string {
  return new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

function pesanTeks(t: Ticket): string {
  return [
    t.id,
    `Prioritas: ${t.prioritas} (SLA ${t.sla})`,
    `Kategori: ${t.kategori}`,
    `Lokasi: ${t.lokasi}`,
    `Gejala: ${t.gejala}`,
    "Langkah:",
    ...t.langkah.map((l, i) => `${i + 1}. ${l}`),
  ].join("\n");
}

export default function App() {
  const [snap, setSnap] = useState<Snapshot>(() => muat());
  const [ditanya, setDitanya] = useState<string[]>([]);
  const [teksKeluhan, setTeksKeluhan] = useState("");
  const [jejak, setJejak] = useState<BarisJejak[]>([]);
  const [waktuJejak, setWaktuJejak] = useState("");
  const [salin, setSalin] = useState("Copy tiket");
  const [aiStatus, setAiStatus] = useState<"mati" | "aktif" | "gagal">(
    snap.aiMode ? "aktif" : "mati",
  );
  const [pengaturanAi, setPengaturanAi] = useState(false);
  const [drafAi, setDrafAi] = useState(snap.ai);
  const [dilihat, setDilihat] = useState<Ticket | null>(null);
  const [filter, setFilter] = useState<FilterTiket>({});
  const berkasImpor = useRef<HTMLInputElement>(null);
  const areaTeks = useRef<HTMLTextAreaElement>(null);
  const ujungFeed = useRef<HTMLDivElement>(null);
  const tombolTutup = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    simpan(snap);
  }, [snap]);

  useEffect(() => {
    if (!dilihat) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDilihat(null);
    };
    window.addEventListener("keydown", onKey);
    tombolTutup.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [dilihat]);

  useEffect(() => {
    ujungFeed.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [snap.pesan.length]);

  const statistik = useMemo(
    () => hitungStatistik(snap.riwayat, snap.tiket),
    [snap.riwayat, snap.tiket],
  );
  const riwayatTersaring = useMemo(() => {
    const semua = snap.tiket ? [...snap.riwayat, snap.tiket] : snap.riwayat;
    return saringTiket(semua, filter);
  }, [snap.riwayat, snap.tiket, filter]);
  const indikator = useMemo(
    () => (snap.tiket ? snap.tiket.indikator : indikatorDari(teksKeluhan)),
    [snap.tiket, teksKeluhan],
  );

  function tambahPesan(siapa: Pesan["siapa"], teks: string) {
    setSnap((s) => ({ ...s, pesan: [...s.pesan, { id: idBaru(), siapa, teks }] }));
  }

  function catatJejak(t: Ticket) {
    const waktu = jamSekarang();
    setWaktuJejak(waktu);
    setJejak([
      { tahap: "baca", isi: "keluhan diterima" },
      { tahap: "cek", isi: "kelengkapan informasi" },
      { tahap: "klasifikasi", isi: t.kategori },
      { tahap: "prioritas", isi: t.prioritas },
      { tahap: "tiket", isi: "susun dan terbitkan" },
    ]);
  }

  function terbitkan(teks: string) {
    const counter = snap.counter + 1;
    const tiketBaru = susunTicket(teks, counter);
    const riwayat = snap.tiket ? [...snap.riwayat, snap.tiket] : snap.riwayat;
    const analisis = `Analisis: keluhan ini masuk kategori ${tiketBaru.kategori}. Prioritas ${tiketBaru.prioritas} karena ${alasanPrioritas(tiketBaru.indikator)}. SLA ${tiketBaru.sla}. Tiket ${tiketBaru.id} diterbitkan dan siap disalin.`;

    setSnap((s) => ({
      ...s,
      counter,
      tiket: tiketBaru,
      riwayat,
      pesan: [...s.pesan, { id: idBaru(), siapa: "agent", teks: analisis }],
    }));
    setDitanya([]);
    setTeksKeluhan("");
    catatJejak(tiketBaru);

    if (snap.aiMode) {
      void mintaAnalisis(tiketBaru, snap.ai).then((jawab) => {
        if (jawab) {
          setAiStatus("aktif");
          tambahPesan("ai", jawab);
        } else {
          setAiStatus("gagal");
          setTimeout(() => setAiStatus(snap.aiMode ? "aktif" : "mati"), 3000);
        }
      });
    }
  }

  function kirim(teks: string) {
    const isi = teks.replace(/\s+/g, " ").trim();
    if (!isi) return;
    tambahPesan("user", isi);
    if (areaTeks.current) areaTeks.current.value = "";

    const gabung = teksKeluhan ? `${teksKeluhan} ${isi}` : isi;
    const prioritas = prioritasDari(gabung, indikatorDari(gabung));
    const slot = slotDari(gabung);
    const tanya = bolehBertanya(prioritas) ? pertanyaanBerikutnya(slot, ditanya as never) : null;

    if (tanya) {
      setDitanya([...ditanya, tanya.id]);
      setTeksKeluhan(gabung);
      tambahPesan("agent", tanya.teks);
      return;
    }
    terbitkan(gabung);
  }

  function pakaiChip(teks: string) {
    if (areaTeks.current) areaTeks.current.value = teks;
    kirim(teks);
  }

  function koreksiKategori() {
    if (!snap.tiket) return;
    const kategori = kategoriBerikutnya(snap.tiket.kategori);
    const tiketBaru: Ticket = {
      ...snap.tiket,
      kategori,
      langkah: [...LANGKAH[kategori]],
    };
    setSnap((s) => ({
      ...s,
      tiket: tiketBaru,
      pesan: [
        ...s.pesan,
        {
          id: idBaru(),
          siapa: "agent",
          teks: `Kategori diubah manual menjadi "${kategori}". Perubahan tercatat pada jejak audit.`,
        },
      ],
    }));
  }

  function ubahStatus(status: Status) {
    setSnap((s) => (s.tiket ? { ...s, tiket: { ...s.tiket, status } } : s));
  }

  async function salinTiket() {
    if (!snap.tiket) return;
    try {
      await navigator.clipboard.writeText(pesanTeks(snap.tiket));
      setSalin("Tersalin");
    } catch {
      setSalin("Gagal menyalin");
    }
    setTimeout(() => setSalin("Copy tiket"), 1200);
  }

  function ekspor() {
    const csv = keCsv(snap.riwayat, snap.tiket);
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tiket-triage-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function unduhJson() {
    const blob = new Blob([eksporJson(snap)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `triage-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function imporBerkas(file: File | null) {
    if (!file) return;
    const teks = await file.text();
    const hasil = imporJson(teks);
    if (!hasil) {
      tambahPesan("agent", "Berkas backup tidak dikenali. Pastikan file JSON hasil Ekspor JSON.");
      return;
    }
    setSnap(hasil);
    setDitanya([]);
    setTeksKeluhan("");
    setJejak([]);
    tambahPesan("agent", "Backup dipulihkan dari berkas JSON.");
  }

  function reset() {
    hapus();
    setSnap(snapshotAwal());
    setDitanya([]);
    setTeksKeluhan("");
    setJejak([]);
    setAiStatus("mati");
    setSalin("Copy tiket");
  }

  function simpanAi() {
    const url = drafAi.url.trim() || AI_DEFAULT.url;
    const flowId = drafAi.flowId.trim() || AI_DEFAULT.flowId;
    setSnap((s) => ({ ...s, ai: { url, flowId }, aiMode: true }));
    setAiStatus("aktif");
    setPengaturanAi(false);
  }

  const labelAi =
    aiStatus === "mati"
      ? "Mode AI: mati"
      : aiStatus === "gagal"
        ? "Mode AI: gagal (pakai aturan tetap)"
        : "Mode AI: aktif";

  return (
    <div className="app">
      <main className="chat">
        <header className="bar">
          <h1>Triage Keluhan IT</h1>
          <span className="sub">demo capstone · tanpa jaringan</span>
        </header>

        <div className="feed" role="log" aria-live="polite">
          {snap.pesan.map((m) => (
            <div key={m.id} className={`bubble ${m.siapa}`}>
              {m.siapa === "ai" && <span className="tag-ai">AI</span>}
              <span className="btext">{m.teks}</span>
            </div>
          ))}
          <div ref={ujungFeed} />
        </div>

        <div className="chip-baris">
          <span className="chip-label">Contoh keluhan</span>
          {CHIP.map((c) => (
            <button key={c} type="button" className="chip" onClick={() => pakaiChip(c)}>
              {c}
            </button>
          ))}
        </div>

        <div className="composer">
          <label className="sr" htmlFor="keluhan">
            Keluhan
          </label>
          <textarea
            id="keluhan"
            ref={areaTeks}
            rows={2}
            placeholder="Tulis keluhan… (Enter kirim, Shift+Enter baris baru)"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                kirim(e.currentTarget.value);
              }
              if (e.key === "Escape") e.currentTarget.value = "";
            }}
          />
          <button
            type="button"
            className="kirim"
            aria-label="Kirim"
            onClick={() => kirim(areaTeks.current?.value ?? "")}
          >
            Kirim
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </main>

      <aside className="sisi">
        <section className="kartu tetap tiket-kartu">
          <h2>Tiket</h2>
          <p className="bantu">Siap copy ke sistem tiket sekolah.</p>
          <TicketCard
            tiket={snap.tiket}
            onStatus={ubahStatus}
            onKoreksi={koreksiKategori}
            onSalin={salinTiket}
            salin={salin}
          />
        </section>

        <section className="kartu">
          <h2>Prioritas</h2>
          <p className="bantu">Dihitung dari aturan tetap, bukan tebakan model.</p>
          <PriorityMeter prioritas={snap.tiket?.prioritas ?? null} />
        </section>

        <section className="kartu">
          <h2>Indikator</h2>
          <p className="bantu">Chip menyala saat agent mendeteksi kondisi itu.</p>
          <Indicators aktif={indikator} />
        </section>

        <section className="kartu tetap jejak-kartu">
          <h2>Jejak Agent</h2>
          <p className="bantu">Langkah yang dijalankan sebelum tiket terbit.</p>
          <Trace baris={jejak} waktu={waktuJejak} />
        </section>

        <section className="kartu">
          <h2>Riwayat</h2>
          <p className="bantu">Klik satu tiket untuk melihat detailnya.</p>
          <div className="filter">
            <input
              type="search"
              aria-label="Cari tiket"
              placeholder="Cari id, gejala, lokasi…"
              value={filter.teks ?? ""}
              onChange={(e) => setFilter({ ...filter, teks: e.target.value })}
            />
            <select
              aria-label="Filter kategori"
              value={filter.kategori ?? ""}
              onChange={(e) =>
                setFilter({ ...filter, kategori: e.target.value as FilterTiket["kategori"] })
              }
            >
              <option value="">Semua kategori</option>
              {URUTAN_KATEGORI.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter prioritas"
              value={filter.prioritas ?? ""}
              onChange={(e) =>
                setFilter({ ...filter, prioritas: e.target.value as FilterTiket["prioritas"] })
              }
            >
              <option value="">Semua prioritas</option>
              {(["Rendah", "Sedang", "Tinggi", "Kritis"] as const).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter status"
              value={filter.status ?? ""}
              onChange={(e) =>
                setFilter({ ...filter, status: e.target.value as FilterTiket["status"] })
              }
            >
              <option value="">Semua status</option>
              {(["Baru", "Dikerjakan", "Selesai"] as const).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <Riwayat daftar={riwayatTersaring} aktif={null} onPilih={setDilihat} />
        </section>

        <section className="kartu">
          <h2>Statistik</h2>
          <p className="bantu">Ringkasan tiket pada sesi ini.</p>
          <StatistikPanel s={statistik} />
        </section>

        <div className="kaki">
          <span>Prototipe capstone</span>
          <div className="kaki-aksi">
            <button type="button" className="tautan" onClick={ekspor}>
              Ekspor CSV
            </button>
            <button type="button" className="tautan" onClick={unduhJson}>
              Ekspor JSON
            </button>
            <button type="button" className="tautan" onClick={() => berkasImpor.current?.click()}>
              Impor JSON
            </button>
            <input
              ref={berkasImpor}
              type="file"
              accept="application/json,.json"
              className="sr"
              aria-label="Berkas backup JSON"
              onChange={(e) => {
                void imporBerkas(e.target.files?.[0] ?? null);
                e.target.value = "";
              }}
            />
            <button type="button" className="tautan" onClick={reset}>
              Reset demo
            </button>
            <button type="button" className="tautan" onClick={() => setPengaturanAi((v) => !v)}>
              {labelAi}
            </button>
          </div>
        </div>

        {pengaturanAi && (
          <div className="ai-form">
            <label>
              URL Langflow
              <input
                value={drafAi.url}
                onChange={(e) => setDrafAi({ ...drafAi, url: e.target.value })}
                placeholder={AI_DEFAULT.url}
              />
            </label>
            <label>
              Flow ID
              <input
                value={drafAi.flowId}
                onChange={(e) => setDrafAi({ ...drafAi, flowId: e.target.value })}
                placeholder={AI_DEFAULT.flowId}
              />
            </label>
            <div className="ai-aksi">
              <button type="button" className="kecil" onClick={simpanAi}>
                Simpan &amp; aktifkan
              </button>
              <button
                type="button"
                className="kecil"
                onClick={() => {
                  setSnap((s) => ({ ...s, aiMode: false }));
                  setAiStatus("mati");
                  setPengaturanAi(false);
                }}
              >
                Matikan
              </button>
            </div>
          </div>
        )}
      </aside>

      {dilihat && (
        <div
          className="overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`Detail ${dilihat.id}`}
        >
          <div className="dialog">
            <div className="dialog-atas">
              <code>{dilihat.id}</code>
              <button
                type="button"
                className="kecil"
                ref={tombolTutup}
                onClick={() => setDilihat(null)}
              >
                Tutup
              </button>
            </div>
            <p className="mono">
              {dilihat.prioritas} · {dilihat.sla} · {dilihat.kategori} · {dilihat.status}
            </p>
            <p>{dilihat.gejala}</p>
            <ol className="langkah">
              {dilihat.langkah.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
