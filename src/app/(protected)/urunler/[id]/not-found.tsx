import Link from "next/link";

export default function ProductNotFound() {
  return (
    <div className="card status-panel">
      <h1>Ürün bulunamadı</h1>
      <p>Adres eksik veya yanlış yazılmış olabilir.</p>
      <Link href="/urunler" className="button button-primary">
        Ürünlere dön
      </Link>
    </div>
  );
}
