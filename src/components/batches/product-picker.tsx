"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { findByCode, findByText } from "@/lib/lists/search";
import { adet } from "@/lib/movements/input";
import type { PickerProduct } from "@/lib/products/data";

const SHOWN = 6;

/**
 * One field for scanning and for searching. A scanner types the code and Enter;
 * a complete code or a single match is added at once.
 */
export function ProductPicker({
  products,
  chosen,
  onPick,
  disabled,
}: {
  products: PickerProduct[];
  chosen: ReadonlySet<string>;
  onPick: (product: PickerProduct) => void;
  disabled: boolean;
}) {
  const [text, setText] = useState("");
  const [told, setTold] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const matches = findByText(products, text);

  function pick(product: PickerProduct) {
    onPick(product);
    setTold(`${product.name} eklendi.`);
    setText("");
    input.current?.focus();
  }

  return (
    <div className="picker">
      <div className="field">
        <label htmlFor="urun-bul">Barkod okutun veya ürün arayın</label>
        <input
          ref={input}
          id="urun-bul"
          type="search"
          autoComplete="off"
          maxLength={200}
          placeholder="Barkod, ürün kodu veya ad"
          aria-describedby="urun-bul-yardim"
          value={text}
          disabled={disabled}
          onChange={(event) => {
            setText(event.target.value);
            setTold("");
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            // Enter belongs to the scanner here and must not send the form.
            event.preventDefault();
            const product =
              findByCode(products, text) ??
              (matches.length === 1 ? matches[0] : undefined);
            if (product) pick(product);
            else if (text.trim())
              setTold(
                matches.length === 0
                  ? "Bu kodla veya adla etkin ürün bulunamadı."
                  : "Birden çok ürün uyuyor; listeden seçin.",
              );
          }}
        />
        <p id="urun-bul-yardim" className="muted">
          Barkod okuyucu Enter tuşuna kendisi basar. Aynı ürünü yeniden
          okutursanız adedi bir artar.
        </p>
      </div>
      <p role="status" className="picker-status">
        {told}
      </p>
      {text.trim() && matches.length > 0 && (
        <ul className="picker-list" aria-label="Bulunan ürünler">
          {matches.slice(0, SHOWN).map((product) => (
            <li key={product.id}>
              <button
                type="button"
                className="find-item"
                disabled={disabled}
                onClick={() => pick(product)}
              >
                <span className="tile area-stok">
                  <Icon name={chosen.has(product.id) ? "check" : "plus"} />
                </span>
                <span className="find-item-text">
                  <strong>{product.name}</strong>
                  <span className="muted">
                    {product.sku} · Stok {adet(product.stock)}
                    {product.shelf && ` · Raf ${product.shelf}`}
                  </span>
                </span>
              </button>
            </li>
          ))}
          {matches.length > SHOWN && (
            <li className="muted picker-more">
              {matches.length - SHOWN} ürün daha var; aramayı daraltın.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
