import { searchText } from "../lists/search";
import { normalizeName } from "../validation/name";
import { parseWholeNumber } from "../validation/whole-number";
import { type ProductInput, parseProduct } from "./input";

export const IMPORT_MAX_ROWS = 500;
export const IMPORT_MAX_TEXT = 200_000;

export type ImportRow = {
  category: string;
  product: Omit<ProductInput, "categoryId">;
  /** Stock on the shelf today; 0 records no movement. */
  opening: number;
};
/** One line of the table as it is shown before anything is saved. */
export type PreviewRow = {
  line: number;
  name: string;
  sku: string;
  category: string;
  opening: string;
  errors: string[];
};

const columns = {
  name: ["urun adi", "ad", "urun", "adi"],
  sku: ["urun kodu (sku)", "urun kodu", "sku", "kod", "stok kodu"],
  category: ["kategori", "grup"],
  opening: [
    "stok",
    "mevcut stok",
    "mevcut stok (adet)",
    "acilis stogu",
    "adet",
  ],
  minimumStock: ["minimum stok", "minimum stok (adet)", "en az stok"],
  leadTimeDays: ["tedarik suresi", "tedarik suresi (gun)"],
  safetyDays: ["guvenlik suresi", "guvenlik suresi (gun)", "guvenlik gunu"],
  barcode: ["barkod"],
  shelf: ["raf", "raf yeri"],
  purchasePrice: ["alis fiyati", "alis fiyati (tl)", "alis", "maliyet"],
  salePrice: ["satis fiyati", "satis fiyati (tl)", "satis", "fiyat"],
} as const;
type ColumnName = keyof typeof columns;
/** The header line of the template; every other column may be left out. */
export const TEMPLATE_HEADER = [
  "Ürün adı",
  "Ürün kodu",
  "Kategori",
  "Stok",
  "Minimum stok",
  "Tedarik süresi",
  "Güvenlik süresi",
  "Barkod",
  "Raf",
  "Alış fiyatı",
  "Satış fiyatı",
];

/** Rows of a copied sheet (tabs) or a CSV file, with quoted cells (RFC 4180). */
export function parseTable(text: string) {
  const input = text.replace(/^\uFEFF/, "");
  const firstLine = input.slice(0, input.search(/\r|\n|$/));
  const separator = firstLine.includes("\t")
    ? "\t"
    : firstLine.includes(";")
      ? ";"
      : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endCell = () => {
    row.push(cell.trim());
    cell = "";
  };
  for (let at = 0; at < input.length; at += 1) {
    const letter = input[at];
    if (quoted) {
      if (letter !== '"') cell += letter;
      else if (input[at + 1] === '"') {
        cell += '"';
        at += 1;
      } else quoted = false;
    } else if (letter === '"' && !cell.trim()) {
      cell = "";
      quoted = true;
    } else if (letter === separator) endCell();
    else if (letter === "\n" || letter === "\r") {
      if (letter === "\r" && input[at + 1] === "\n") at += 1;
      endCell();
      rows.push(row);
      row = [];
    } else cell += letter;
  }
  endCell();
  rows.push(row);
  return rows;
}

const findColumn = (title: string) => {
  const wanted = searchText(title.replace(/\s+/g, " ").trim());
  return (Object.keys(columns) as ColumnName[]).find((name) =>
    (columns[name] as readonly string[]).includes(wanted),
  );
};

/** Excel may write "1.250,00" or "149.90 ₺"; only the clear cases are changed. */
const price = (text: string) =>
  text
    .replace(/[₺\s]|TL$/gi, "")
    .replace(
      /^(\d{1,3}(?:\.\d{3})+),(\d{1,2})$/,
      (_all, whole, part) => `${whole.replaceAll(".", "")},${part}`,
    );

export type ImportResult =
  | { ok: false; message: string }
  | { ok: true; rows: ImportRow[]; preview: PreviewRow[] };

/** Checks every line, so that all mistakes are shown at once. */
export function parseImport(input: unknown): ImportResult {
  const text = typeof input === "string" ? input : "";
  if (!text.trim())
    return { ok: false, message: "Önce tabloyu yapıştırın veya dosya seçin." };
  if (text.length > IMPORT_MAX_TEXT)
    return {
      ok: false,
      message: "Tablo çok büyük. Daha küçük parçalara bölün.",
    };
  const [header, ...body] = parseTable(text);
  const places = new Map<ColumnName, number>();
  for (const [index, title] of header.entries()) {
    const name = findColumn(title);
    if (!name) continue;
    if (places.has(name))
      return {
        ok: false,
        message: `“${title.slice(0, 40)}” sütunu iki kez var. Birini silin.`,
      };
    places.set(name, index);
  }
  if (!places.has("name") || !places.has("sku") || !places.has("category"))
    return {
      ok: false,
      message:
        "İlk satırda en az “Ürün adı”, “Ürün kodu” ve “Kategori” başlıkları olmalı.",
    };
  const lines = body
    .map((cells, index) => ({ cells, line: index + 2 }))
    .filter(({ cells }) => cells.some(Boolean));
  if (lines.length === 0)
    return { ok: false, message: "Başlığın altında ürün satırı yok." };
  if (lines.length > IMPORT_MAX_ROWS)
    return {
      ok: false,
      message: `Bir seferde en fazla ${IMPORT_MAX_ROWS} ürün eklenebilir. Listeyi bölün.`,
    };

  const skus = new Map<string, number>();
  const barcodes = new Map<string, number>();
  const rows: ImportRow[] = [];
  const preview = lines.map(({ cells, line }): PreviewRow => {
    const read = (name: ColumnName) => cells[places.get(name) ?? -1] ?? "";
    const errors: string[] = [];
    const category = normalizeName(read("category"), "Kategori", 100);
    if (!category.ok) errors.push(category.message);
    const opening = parseWholeNumber(read("opening") || "0");
    if (!opening.ok) errors.push(`Stok: ${opening.message}`);
    const parsed = parseProduct({
      name: read("name"),
      sku: read("sku"),
      // The category is found or created by its name while saving.
      categoryId: "00000000-0000-0000-0000-000000000000",
      minimumStock: read("minimumStock") || "0",
      leadTimeDays: read("leadTimeDays") || "0",
      safetyDays: read("safetyDays") || "0",
      barcode: read("barcode"),
      shelf: read("shelf"),
      purchasePrice: price(read("purchasePrice")),
      salePrice: price(read("salePrice")),
    });
    if (!parsed.ok) errors.push(...Object.values(parsed.errors));
    else {
      const { sku, barcode } = parsed.product;
      const sameSku = skus.get(sku);
      if (sameSku) errors.push(`${sku} kodu ${sameSku}. satırda da var.`);
      else skus.set(sku, line);
      const sameBarcode = barcode ? barcodes.get(barcode) : undefined;
      if (sameBarcode) errors.push(`Bu barkod ${sameBarcode}. satırda da var.`);
      else if (barcode) barcodes.set(barcode, line);
      if (category.ok && opening.ok && errors.length === 0) {
        const { categoryId: _unused, ...product } = parsed.product;
        rows.push({ category: category.name, product, opening: opening.value });
      }
    }
    return {
      line,
      name: read("name").slice(0, 200),
      sku: parsed.ok ? parsed.product.sku : read("sku").slice(0, 64),
      category: read("category").slice(0, 100),
      opening: read("opening").slice(0, 20) || "0",
      errors,
    };
  });
  return { ok: true, rows, preview };
}
