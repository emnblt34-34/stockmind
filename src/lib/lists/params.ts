export const PAGE_SIZE = 25;

export type RawParams = Record<string, string | string[] | undefined>;

/** A filter read from the address. `values` refill the form after an error. */
export type ParsedFilter<Filter, Key extends string> = {
  filter: Filter;
  values: Record<Key, string>;
  errors: Partial<Record<Key, string>>;
  /** Texts such as "Kategori: Çevre", for showing what is applied. */
  active: string[];
};

export function readParam(raw: RawParams, key: string) {
  const value = raw[key];
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

/** Anything that is not a page number means the first page. */
export function parsePage(raw: RawParams) {
  const text = readParam(raw, "sayfa");
  return /^[1-9]\d{0,8}$/.test(text) ? Number(text) : 1;
}

/** Accepts only an existing calendar day written as YYYY-MM-DD. */
export function isDay(text: string) {
  // PostgreSQL has no year 0.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || text < "0001") return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

/** "2026-12-15" becomes "15.12.2026". */
export const formatDay = (day: string) => day.split("-").reverse().join(".");

/** Builds an address without the empty values. */
export function listHref(
  path: string,
  params: Record<string, string | number | null | undefined>,
  hash = "",
) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (value) query.set(key, String(value));
  return `${path}${query.size > 0 ? `?${query}` : ""}${hash}`;
}

/** First, last and the pages around the current one, in order. */
export const pageNumbers = (page: number, pages: number) =>
  [...new Set([1, page - 1, page, page + 1, pages])]
    .filter((number) => number >= 1 && number <= pages)
    .sort((a, b) => a - b);

/** For a list that is already in memory. A page past the end is the last one. */
export function pageOf<Item>(items: Item[], page: number) {
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const shown = Math.min(page, pages);
  return {
    page: shown,
    pages,
    rows: items.slice((shown - 1) * PAGE_SIZE, shown * PAGE_SIZE),
  };
}
