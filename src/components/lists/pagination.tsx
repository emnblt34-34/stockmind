import Link from "next/link";
import { Fragment } from "react";
import { PAGE_SIZE, pageNumbers } from "@/lib/lists/params";

export function Pagination({
  label,
  unit,
  page,
  pages,
  total,
  href,
}: {
  label: string;
  /** What is counted, e.g. "ürün". */
  unit: string;
  page: number;
  pages: number;
  total: number;
  href: (page: number) => string;
}) {
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(total, page * PAGE_SIZE);
  const numbers = pageNumbers(page, pages);
  const step = (target: number, text: string) =>
    target >= 1 && target <= pages ? (
      <Link
        href={href(target)}
        prefetch={false}
        className="button button-secondary"
      >
        {text}
      </Link>
    ) : (
      // Not a link: there is no such page.
      <span className="button button-secondary page-disabled">{text}</span>
    );
  return (
    <div className="pagination">
      <p className="muted">
        Toplam {total.toLocaleString("tr-TR")} {unit} içinden{" "}
        {first.toLocaleString("tr-TR")}–{last.toLocaleString("tr-TR")} arası
        gösteriliyor · Sayfa {page.toLocaleString("tr-TR")} /{" "}
        {pages.toLocaleString("tr-TR")}
      </p>
      {pages > 1 && (
        <nav aria-label={label}>
          {step(page - 1, "Önceki")}
          {numbers.map((number, index) => (
            <Fragment key={number}>
              {index > 0 && number - numbers[index - 1] > 1 && (
                <span className="page-number" aria-hidden="true">
                  …
                </span>
              )}
              <Link
                href={href(number)}
                prefetch={false}
                aria-label={`Sayfa ${number}`}
                aria-current={number === page ? "page" : undefined}
                className={`page-number button button-${number === page ? "primary" : "secondary"}`}
              >
                {number.toLocaleString("tr-TR")}
              </Link>
            </Fragment>
          ))}
          {step(page + 1, "Sonraki")}
        </nav>
      )}
    </div>
  );
}
