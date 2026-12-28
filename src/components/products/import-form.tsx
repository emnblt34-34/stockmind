"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useActionState, useState } from "react";
import {
  type ImportState,
  importList,
} from "@/app/(protected)/urunler/ice-aktar/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import {
  IMPORT_MAX_ROWS,
  IMPORT_MAX_TEXT,
  TEMPLATE_HEADER,
} from "@/lib/products/import";

const example = ["Kablosuz Mouse", "SM-1001", "Aksesuar", "20", "10", "7", "3"];
const template = `data:text/csv;charset=utf-8,${encodeURIComponent(
  `\uFEFF${TEMPLATE_HEADER.join(";")}\r\n${example.join(";")};;A-1;250,00;399,90\r\n`,
)}`;

/** Turkish Excel still writes the old Windows code page in "CSV" files. */
async function readFile(file: File) {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1254").decode(bytes);
  }
}

export function ImportForm() {
  const [table, setTable] = useState("");
  const [fileError, setFileError] = useState("");
  const [state, action, pending] = useActionState(
    async (previous: ImportState, form: FormData): Promise<ImportState> => {
      let next: ImportState;
      try {
        next = await importList(previous, form);
      } catch (error) {
        unstable_rethrow(error);
        next = {
          ok: false,
          message:
            "Yanıt alınamadı. Ürünler sayfasını kontrol edin; aynı liste ikinci kez eklenmez.",
          checked: null,
          preview: [],
        };
      }
      if (next.saved) setTable("");
      return next;
    },
    { ok: false, message: "", checked: null, preview: [] },
  );
  const ready = state.checked !== null && state.checked === table;

  return (
    <form action={action} className="page-stack" aria-busy={pending}>
      {state.message && (
        <Notice id="aktarim-sonuc" ok={state.ok} focusKey={state}>
          {state.message}{" "}
          {state.saved && (
            <Link href="/urunler" className="notice-link">
              Ürünlere git
            </Link>
          )}
        </Notice>
      )}
      <Card>
        <div className="section-heading">
          <h2>1. Tabloyu getirin</h2>
          <a
            href={template}
            download="stockmind-urun-sablonu.csv"
            className="button button-secondary"
          >
            <Icon name="download" />
            Boş şablon indir
          </a>
          <p className="muted basis-full">
            Excel'de başlık satırıyla birlikte seçip kopyalayın, aşağıya
            yapıştırın. Ürün adı, ürün kodu ve kategori zorunludur. Diğer
            sütunlar: {TEMPLATE_HEADER.slice(3).join(", ")}. En fazla{" "}
            {IMPORT_MAX_ROWS} ürün.
          </p>
        </div>
        <div className="form-section">
          <Field id="aktarim-tablo" label="Tablo">
            {(control) => (
              <textarea
                {...control}
                name="table"
                rows={8}
                maxLength={IMPORT_MAX_TEXT}
                spellCheck={false}
                wrap="off"
                className="sku"
                value={table}
                readOnly={pending}
                onChange={(event) => setTable(event.target.value)}
              />
            )}
          </Field>
          <Field
            id="aktarim-dosya"
            label="veya CSV dosyası seçin"
            help="Excel dosyasını (.xlsx) önce “CSV” olarak kaydedin."
            error={fileError || undefined}
          >
            {(control) => (
              <input
                {...control}
                type="file"
                accept=".csv,.txt,text/csv"
                disabled={pending}
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  const tooBig = file.size > IMPORT_MAX_TEXT * 2;
                  setFileError(
                    tooBig
                      ? "Dosya çok büyük. Listeyi bölün."
                      : /\.xlsx?$/i.test(file.name)
                        ? "Bu bir Excel dosyası. CSV olarak kaydedin veya hücreleri kopyalayıp yapıştırın."
                        : "",
                  );
                  if (!tooBig && !/\.xlsx?$/i.test(file.name))
                    setTable(await readFile(file));
                }}
              />
            )}
          </Field>
          <div className="form-actions">
            <Button
              type="submit"
              name="intent"
              value="check"
              variant={ready ? "secondary" : "primary"}
              disabled={pending || !table.trim()}
            >
              {pending ? "Bekleyin…" : "Kontrol et"}
            </Button>
          </div>
        </div>
      </Card>
      {state.preview.length > 0 && (
        <Card>
          <div className="section-heading">
            <h2>2. Kontrol edin</h2>
            <Button
              type="submit"
              name="intent"
              value="save"
              disabled={pending || !ready}
            >
              {pending ? "Bekleyin…" : `${state.preview.length} ürünü ekle`}
            </Button>
            {!ready && (
              <p className="muted basis-full">
                Tabloyu düzelttikten sonra yeniden “Kontrol et”e basın.
              </p>
            )}
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Ürün</th>
                <th scope="col">Ürün kodu (SKU)</th>
                <th scope="col">Kategori</th>
                <th scope="col" className="number">
                  Stok
                </th>
                <th scope="col">Sonuç</th>
              </tr>
            </thead>
            <tbody>
              {state.preview.map((row) => (
                <tr key={row.line}>
                  <th scope="row">
                    {row.name || "—"}{" "}
                    <span className="muted block">{row.line}. satır</span>
                  </th>
                  <td data-label="SKU" className="sku">
                    {row.sku || "—"}
                  </td>
                  <td data-label="Kategori">{row.category || "—"}</td>
                  <td data-label="Stok" className="number">
                    {row.opening}
                  </td>
                  <td>
                    {row.errors.length === 0 ? (
                      <Badge>Hazır</Badge>
                    ) : (
                      <ul className="error-list">
                        {row.errors.map((error) => (
                          <li key={error}>{error}</li>
                        ))}
                      </ul>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </form>
  );
}
