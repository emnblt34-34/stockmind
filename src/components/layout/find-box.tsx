"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { searchText } from "@/lib/lists/search";
import { jobs } from "@/lib/navigation";

type Product = { id: string; name: string; sku: string; stock: number };

/** Ctrl+K: finds a task by what it is for, and a product by name or code. */
export function FindBox() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  // The results are on the page only while they are used.
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const text = query.trim();

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      // AltGr is Ctrl+Alt on Windows and types letters of its own.
      if (event.altKey || event.shiftKey) return;
      if (!event.ctrlKey && !event.metaKey) return;
      if (event.key.toLowerCase() !== "k") return;
      // Another open dialog keeps the page behind it closed.
      if (document.querySelector("dialog[open]")) return;
      event.preventDefault();
      setOpen(true);
      dialog.current?.showModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setProducts([]);
    if (text.length < 2) return;
    const stop = new AbortController();
    const wait = setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/arama?ara=${encodeURIComponent(text.slice(0, 200))}`,
          { signal: stop.signal, cache: "no-store" },
        );
        if (response.ok) setProducts(await response.json());
      } catch {
        // The tasks are still found without the server.
      }
    }, 200);
    return () => {
      clearTimeout(wait);
      stop.abort();
    };
  }, [text]);

  const words = searchText(text).split(/\s+/).filter(Boolean);
  const found = jobs.filter((job) => {
    const all = searchText(`${job.title} ${job.description} ${job.words}`);
    return words.every((word) => all.includes(word));
  });
  const shown = text ? found.slice(0, 6) : found.slice(0, 7);
  const close = () => dialog.current?.close();

  function openFirst(event: FormEvent) {
    event.preventDefault();
    const href = products[0]
      ? `/urunler/${products[0].id}/ozet`
      : shown[0]?.href;
    if (!text || !href) return;
    close();
    router.push(href);
  }

  return (
    <>
      <button
        type="button"
        className="find-button"
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        <Icon name="search" />
        <span className="find-text">Ürün ara veya ne yapacağınızı yazın</span>
        <span className="find-short">Ara</span>
        <kbd>Ctrl K</kbd>
      </button>
      <dialog
        ref={dialog}
        className="find-dialog"
        aria-label="Ürün veya işlem ara"
        onClose={() => {
          setQuery("");
          setOpen(false);
        }}
      >
        <form className="find-form" onSubmit={openFirst}>
          <label htmlFor="bul" className="sr-only">
            Ne arıyorsunuz?
          </label>
          <input
            id="bul"
            type="search"
            autoComplete="off"
            maxLength={200}
            placeholder="Örnek: mouse, sayım, sipariş ver"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <Button variant="secondary" onClick={close}>
            Kapat
          </Button>
        </form>
        <div className="find-results">
          {open && products.length > 0 && (
            <section aria-label="Ürünler">
              <p className="nav-caption">Ürünler</p>
              {products.map((product) => (
                <Link
                  key={product.id}
                  href={`/urunler/${product.id}/ozet`}
                  prefetch={false}
                  onClick={close}
                  className="find-item"
                >
                  <span className="tile area-stok">
                    <Icon name="box" />
                  </span>
                  <span className="find-item-text">
                    <strong>{product.name}</strong>
                    <span className="muted">
                      {product.sku} · {product.stock.toLocaleString("tr-TR")}{" "}
                      adet
                    </span>
                  </span>
                </Link>
              ))}
            </section>
          )}
          {open && shown.length > 0 && (
            <section aria-label="İşlemler">
              <p className="nav-caption">Ne yapmak istiyorsunuz?</p>
              {shown.map((job) => (
                <Link
                  key={job.title}
                  href={job.href}
                  prefetch={false}
                  onClick={close}
                  className="find-item"
                >
                  <span className={`tile area-${job.area}`}>
                    <Icon name={job.icon} />
                  </span>
                  <span className="find-item-text">
                    <strong>{job.title}</strong>
                    <span className="muted">{job.description}</span>
                  </span>
                </Link>
              ))}
            </section>
          )}
          <p role="status" className="muted find-status">
            {text && shown.length + products.length === 0
              ? "Eşleşen ürün veya işlem yok. Daha kısa bir kelime deneyin."
              : ""}
          </p>
        </div>
      </dialog>
    </>
  );
}
