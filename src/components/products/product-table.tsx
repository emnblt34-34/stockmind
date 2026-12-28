import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import type { ProductRow } from "@/lib/products/data";
import { productStatus } from "@/lib/products/status";

const adet = (value: number) => `${value.toLocaleString("tr-TR")} adet`;

// Below 768 px each row becomes a card; data-label supplies the column name.
export function ProductTable({ products }: { products: ProductRow[] }) {
  return (
    <table className="data-table">
      <thead>
        <tr>
          <th scope="col">Ürün adı</th>
          <th scope="col">Ürün kodu (SKU)</th>
          <th scope="col">Kategori</th>
          <th scope="col" className="number">
            Mevcut stok
          </th>
          <th scope="col" className="number">
            Minimum stok
          </th>
          <th scope="col">Stok durumu</th>
          <th scope="col">İşlem</th>
        </tr>
      </thead>
      <tbody>
        {products.map((product) => (
          <tr key={product.id} className={product.archived ? "archived" : ""}>
            <th scope="row">
              <Link
                href={`/urunler/${product.id}/ozet`}
                prefetch={false}
                className="name-link"
              >
                {product.name}
              </Link>
            </th>
            <td data-label="SKU" className="sku">
              {product.sku}
            </td>
            <td data-label="Kategori">{product.category}</td>
            <td data-label="Mevcut stok" className="number">
              {adet(product.currentStock)}
            </td>
            <td data-label="Minimum stok" className="number">
              {adet(product.minimumStock)}
            </td>
            <td data-label="Stok durumu">
              <StatusBadge status={productStatus(product)} />
            </td>
            <td>
              <Link
                href={`/urunler/${product.id}`}
                className="button button-secondary"
                aria-label={`${product.name} (${product.sku}) ürününü düzenle`}
              >
                Düzenle
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
