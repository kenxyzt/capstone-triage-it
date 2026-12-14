import type { Ticket, Status, Statistik } from "../engine/triage";
import { INDIKATOR } from "../engine/triage";

const PRIORITAS_URUT = ["Rendah", "Sedang", "Tinggi", "Kritis"] as const;

export function PriorityMeter({ prioritas }: { prioritas: Ticket["prioritas"] | null }) {
  const level = prioritas ? PRIORITAS_URUT.indexOf(prioritas) + 1 : 0;
  return (
    <div className="meter-wrap">
      <div
        className="meter"
        role="img"
        aria-label={`Prioritas: ${prioritas ?? "belum ditentukan"}`}
      >
        {PRIORITAS_URUT.map((p, i) => (
          <span
            key={p}
            className={`blok ${i < level ? "on" : ""} blok-${p.toLowerCase()}`}
            style={{ transitionDelay: `${i * 40}ms` }}
          />
        ))}
      </div>
      <p className="meter-label">{prioritas ?? "belum ditentukan"}</p>
    </div>
  );
}

export function Indicators({ aktif }: { aktif: string[] }) {
  return (
    <div className="indikator">
      {INDIKATOR.map((i) => {
        const nyala = aktif.includes(i.nama);
        return (
          <span key={i.nama} className={`chip-ind ${nyala ? "on" : ""}`}>
            {i.nama}
            <span className="sr">{nyala ? " (aktif)" : " (nonaktif)"}</span>
          </span>
        );
      })}
    </div>
  );
}

export interface BarisJejak {
  tahap: string;
  isi: string;
}

export function Trace({ baris, waktu }: { baris: BarisJejak[]; waktu: string }) {
  if (!baris.length) {
    return <p className="kosong">menunggu keluhan…</p>;
  }
  return (
    <div className="jejak" tabIndex={0} aria-label="Jejak agent">
      {baris.map((b, i) => (
        <div className="baris" key={`${b.tahap}-${i}`} style={{ animationDelay: `${i * 320}ms` }}>
          <span className="jam">{waktu}</span>
          <span className="tahap">{b.tahap}</span>
          <span className="isi">{b.isi}</span>
        </div>
      ))}
    </div>
  );
}

const STATUS: Status[] = ["Baru", "Dikerjakan", "Selesai"];

export function TicketCard({
  tiket,
  onStatus,
  onKoreksi,
  onSalin,
  salin,
}: {
  tiket: Ticket | null;
  onStatus: (s: Status) => void;
  onKoreksi: () => void;
  onSalin: () => void;
  salin: string;
}) {
  if (!tiket) {
    return <p className="kosong">Belum ada tiket. Kirim satu keluhan untuk melihat hasilnya.</p>;
  }
  return (
    <div className="tiket">
      <div className="tiket-atas">
        <code className="id">{tiket.id}</code>
        <span className={`status status-${tiket.status.toLowerCase()}`}>{tiket.status}</span>
      </div>
      <dl>
        <div>
          <dt>Prioritas</dt>
          <dd className={`prio prio-${tiket.prioritas.toLowerCase()}`}>{tiket.prioritas}</dd>
        </div>
        <div>
          <dt>SLA</dt>
          <dd>{tiket.sla}</dd>
        </div>
        <div>
          <dt>Kategori</dt>
          <dd>{tiket.kategori}</dd>
        </div>
        <div>
          <dt>Lokasi</dt>
          <dd>{tiket.lokasi}</dd>
        </div>
      </dl>
      <p className="gejala">{tiket.gejala}</p>
      <ol className="langkah">
        {tiket.langkah.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ol>
      <div className="tiket-aksi">
        <button type="button" className="kecil utama" onClick={onSalin}>
          {salin}
        </button>
        <button type="button" className="kecil" onClick={onKoreksi}>
          Koreksi kategori
        </button>
      </div>
      <div className="status-pilih" role="group" aria-label="Ubah status tiket">
        {STATUS.map((s) => (
          <button
            key={s}
            type="button"
            className={`kecil ${tiket.status === s ? "aktif" : ""}`}
            aria-pressed={tiket.status === s}
            onClick={() => onStatus(s)}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Riwayat({
  daftar,
  aktif,
  onPilih,
}: {
  daftar: Ticket[];
  aktif: Ticket | null;
  onPilih: (t: Ticket) => void;
}) {
  const semua = aktif ? [...daftar, aktif] : daftar;
  if (!semua.length) return <p className="kosong">Riwayat masih kosong.</p>;
  return (
    <ul className="riwayat">
      {[...semua].reverse().map((t) => (
        <li key={t.id}>
          <button type="button" onClick={() => onPilih(t)}>
            <code>{t.id}</code>
            <span className={`titik titik-${t.prioritas.toLowerCase()}`} aria-hidden="true" />
            <span className="kategori">{t.kategori}</span>
            <span className={`status status-${t.status.toLowerCase()}`}>{t.status}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function StatistikPanel({ s }: { s: Statistik }) {
  return (
    <div className="statistik">
      <div>
        <span className="angka">{s.total}</span>
        <span className="label">tiket</span>
      </div>
      <div>
        <span className="angka kritis">{s.kritis}</span>
        <span className="label">kritis</span>
      </div>
      <div>
        <span className="angka">{s.dikerjakan}</span>
        <span className="label">dikerjakan</span>
      </div>
      <div>
        <span className="angka selesai">{s.selesai}</span>
        <span className="label">selesai</span>
      </div>
      {s.perKategori.length > 0 && (
        <ul className="per-kategori">
          {s.perKategori.map((k) => (
            <li key={k.kategori}>
              <span>{k.kategori}</span>
              <b>{k.jumlah}</b>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
