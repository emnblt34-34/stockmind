import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card status-panel">
      <h1>Sayfa bulunamadı</h1>
      <p>Adres değişmiş veya yanlış yazılmış olabilir.</p>
      <Link href="/" className="button button-primary">
        Kontrol paneline dön
      </Link>
    </div>
  );
}
