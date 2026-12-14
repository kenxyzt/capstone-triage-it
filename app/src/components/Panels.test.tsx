// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Indicators, PriorityMeter, Riwayat, StatistikPanel, TicketCard } from "./Panels";
import type { Ticket } from "../engine/triage";

afterEach(cleanup);

const tiket: Ticket = {
  id: "TKT-20261214-001",
  kategori: "Perangkat Cetak",
  prioritas: "Tinggi",
  sla: "3 jam kerja",
  lokasi: "Lab 2",
  gejala: "Printer lab 2 gak mau nyetak",
  indikator: ["Dampak luas", "Perlu kunjungan fisik"],
  langkah: ["Cek antrean cetak", "Matikan printer"],
  dibuat: "2026-12-14T09:00:00.000Z",
  status: "Baru",
};

describe("PriorityMeter", () => {
  it("menampilkan label prioritas dan blok yang menyala sesuai level", () => {
    const { container } = render(<PriorityMeter prioritas="Tinggi" />);
    expect(screen.getByText("Tinggi")).toBeInTheDocument();
    expect(container.querySelectorAll(".blok.on")).toHaveLength(3);
    expect(screen.getByRole("img")).toHaveAccessibleName("Prioritas: Tinggi");
  });

  it("tanpa prioritas: label 'belum ditentukan' dan nol blok menyala", () => {
    const { container } = render(<PriorityMeter prioritas={null} />);
    expect(screen.getByText("belum ditentukan")).toBeInTheDocument();
    expect(container.querySelectorAll(".blok.on")).toHaveLength(0);
  });
});

describe("Indicators", () => {
  it("menandai indikator aktif dengan kelas .on dan teks sr", () => {
    const { container } = render(<Indicators aktif={["Dampak luas"]} />);
    expect(container.querySelectorAll(".chip-ind.on")).toHaveLength(1);
    expect(screen.getByText("(aktif)", { exact: false })).toBeInTheDocument();
    expect(container.querySelectorAll(".chip-ind")).toHaveLength(5);
  });
});

describe("TicketCard", () => {
  it("menampilkan kosong saat belum ada tiket", () => {
    render(
      <TicketCard
        tiket={null}
        onStatus={vi.fn()}
        onKoreksi={vi.fn()}
        onSalin={vi.fn()}
        salin="Copy tiket"
      />,
    );
    expect(screen.getByText(/Belum ada tiket/)).toBeInTheDocument();
  });

  it("menampilkan isi tiket dan memanggil callbacks", () => {
    const onStatus = vi.fn();
    const onKoreksi = vi.fn();
    const onSalin = vi.fn();
    render(
      <TicketCard
        tiket={tiket}
        onStatus={onStatus}
        onKoreksi={onKoreksi}
        onSalin={onSalin}
        salin="Copy tiket"
      />,
    );
    expect(screen.getByText("TKT-20261214-001")).toBeInTheDocument();
    expect(screen.getByText("3 jam kerja")).toBeInTheDocument();
    expect(screen.getByText("Cek antrean cetak")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Selesai" }));
    expect(onStatus).toHaveBeenCalledWith("Selesai");
    fireEvent.click(screen.getByRole("button", { name: "Koreksi kategori" }));
    expect(onKoreksi).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Copy tiket" }));
    expect(onSalin).toHaveBeenCalled();
  });
});

describe("Riwayat", () => {
  it("memanggil onPilih dengan tiket yang diklik", () => {
    const onPilih = vi.fn();
    render(<Riwayat daftar={[tiket]} aktif={null} onPilih={onPilih} />);
    fireEvent.click(screen.getByRole("button", { name: /TKT-20261214-001/ }));
    expect(onPilih).toHaveBeenCalledWith(tiket);
  });

  it("menampilkan pesan kosong kalau daftar kosong", () => {
    render(<Riwayat daftar={[]} aktif={null} onPilih={vi.fn()} />);
    expect(screen.getByText(/Riwayat masih kosong/)).toBeInTheDocument();
  });
});

describe("StatistikPanel", () => {
  it("menampilkan angka dan rincian per kategori", () => {
    render(
      <StatistikPanel
        s={{
          total: 2,
          kritis: 1,
          selesai: 1,
          dikerjakan: 0,
          baru: 1,
          perKategori: [{ kategori: "Jaringan", jumlah: 1 }],
        }}
      />,
    );
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("Jaringan")).toBeInTheDocument();
  });
});
