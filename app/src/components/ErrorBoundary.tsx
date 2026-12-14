import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  galat: Error | null;
}

/** Kalau ada error render, tampilkan pesan yang bisa dibaca — bukan halaman putih kosong. */
export class GalatBoundary extends Component<Props, State> {
  state: State = { galat: null };

  static getDerivedStateFromError(galat: Error): State {
    return { galat };
  }

  componentDidCatch(galat: Error, info: ErrorInfo): void {
    console.error("Triage Keluhan IT — render error:", galat.message, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.galat) return this.props.children;

    return (
      <div className="galat" role="alert">
        <h1>Aplikasi berhenti karena galat</h1>
        <p>
          Tiket yang tersimpan di perangkat ini tidak hilang. Muat ulang halaman; kalau tetap gagal,
          tekan &ldquo;Reset demo&rdquo; di bawah untuk mulai bersih.
        </p>
        <p className="mono">{this.state.galat.message}</p>
        <div className="galat-aksi">
          <button type="button" className="kecil" onClick={() => location.reload()}>
            Muat ulang
          </button>
          <button
            type="button"
            className="kecil"
            onClick={() => {
              localStorage.removeItem("helpdesk-triage-v2");
              location.reload();
            }}
          >
            Reset demo
          </button>
        </div>
      </div>
    );
  }
}
