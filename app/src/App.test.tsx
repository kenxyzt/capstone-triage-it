// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

afterEach(cleanup);

beforeEach(() => {
  if (typeof localStorage === "undefined") {
    const isi = new Map<string, string>();
    const tiruan: Storage = {
      get length() {
        return isi.size;
      },
      clear: () => isi.clear(),
      getItem: (k) => (isi.has(k) ? (isi.get(k) as string) : null),
      key: (i) => [...isi.keys()][i] ?? null,
      removeItem: (k) => void isi.delete(k),
      setItem: (k, v) => void isi.set(k, String(v)),
    };
    Object.defineProperty(globalThis, "localStorage", { value: tiruan, configurable: true });
  }
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
});

describe("App (alur nyata di jsdom)", () => {
  it("chip printer menerbitkan tiket 001 / Tinggi", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Printer lab 2/i }));
    await waitFor(() => expect(screen.getAllByText(/TKT-\d{8}-001/).length).toBeGreaterThan(0));
    expect(screen.getAllByText("Perangkat Cetak").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Tinggi").length).toBeGreaterThan(0);
  });

  it("keluhan ujian langsung Kritis tanpa pertanyaan klarifikasi", async () => {
    render(<App />);
    const kotak = screen.getByLabelText("Keluhan");
    fireEvent.change(kotak, { target: { value: "ujian sebentar lagi tapi wifi mati semua" } });
    fireEvent.keyDown(kotak, { key: "Enter" });
    await waitFor(() => expect(screen.getAllByText("Kritis").length).toBeGreaterThan(0));
    expect(screen.queryByText(/Di ruangan mana/)).not.toBeInTheDocument();
    expect(screen.getByText("30 menit")).toBeInTheDocument();
  });

  it("chip akun menanyakan lokasi lebih dulu", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Akun email guru/i }));
    await waitFor(() => expect(screen.getByText(/Di ruangan mana/)).toBeInTheDocument());
    expect(screen.queryByText(/TKT-/)).not.toBeInTheDocument();
  });

  it("pencarian riwayat menyaring daftar", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Printer lab 2/i }));
    await waitFor(() => expect(screen.getAllByText(/TKT-\d{8}-001/).length).toBeGreaterThan(0));
    const cari = screen.getByLabelText("Cari tiket");
    fireEvent.change(cari, { target: { value: "tidak akan cocok" } });
    await waitFor(() => expect(screen.getByText(/Riwayat masih kosong/)).toBeInTheDocument());
  });

  it("reset mengosongkan tiket dan riwayat", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Printer lab 2/i }));
    await waitFor(() => expect(screen.getAllByText(/TKT-\d{8}-001/).length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole("button", { name: "Reset demo" }));
    await waitFor(() => expect(screen.getByText(/Belum ada tiket/)).toBeInTheDocument());
  });
});
