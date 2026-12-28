import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Sayfa bulunamadı" };

// Outside the protected layout: an unknown address shows no navigation.
export default function NotFound() {
  return (
    <main className="auth-page">
      <div className="card status-panel">
        <h1>Sayfa bulunamadı</h1>
        <p>Adres değişmiş veya yanlış yazılmış olabilir.</p>
        <Link href="/" className="button button-primary">
          Kontrol paneline dön
        </Link>
      </div>
    </main>
  );
}
