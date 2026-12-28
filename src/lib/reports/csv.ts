/**
 * A report is complete or not made at all. This keeps one request within the
 * memory and the time of the database, far below the 1,048,576 rows of Excel.
 */
export const REPORT_MAX_ROWS = 50_000;

/** Text is quoted and made harmless; a number stays one; null stays empty. */
export type Cell = string | number | null;
export type Column<Row> = [title: string, read: (row: Row) => Cell];

// Spreadsheets run a cell that starts with one of these, quoted or not. Some
// skip white space or invisible characters first, or accept the full-width form.
const FORMULA_START = /^[\s\p{C}]*[=+\-@＝＋－＠]|^[\t\r\n]/u;

/** The apostrophe makes it text. It stays visible: the change is not hidden. */
export const safeText = (text: string) =>
  FORMULA_START.test(text) ? `'${text}` : text;

function encode(cell: Cell) {
  if (cell === null) return "";
  // Decimal comma, like the separator: both belong to the Turkish region.
  if (typeof cell === "number") return String(cell).replace(".", ",");
  return `"${safeText(cell).replaceAll('"', '""')}"`;
}

/**
 * Excel in Turkish splits at semicolons, because the comma is its decimal sign,
 * and reads UTF-8 only after a byte order mark. Otherwise this is RFC 4180.
 */
export function toCsv<Row>(columns: Column<Row>[], rows: Row[]) {
  const lines = [
    columns.map(([title]) => title),
    ...rows.map((row) => columns.map(([, read]) => read(row))),
  ];
  return `\uFEFF${lines.map((line) => `${line.map(encode).join(";")}\r\n`).join("")}`;
}
