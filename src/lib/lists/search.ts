const plain: Record<string, string> = Object.fromEntries(
  [..."IİıÇçĞğÖöŞşÜüÂâÎîÛû"].map((letter, index) => [
    letter,
    "iiiccggoossuuaaiiuu"[index],
  ]),
);

/** The same form as public.search_text in the database. */
export const searchText = (text: string) =>
  text
    .replace(/[^\0-\x7f]|I/gu, (letter) => plain[letter] ?? letter)
    .toLowerCase();

type Findable = { name: string; sku: string; barcode: string | null };

const code = (text: string) => text.replace(/\s/g, "").toUpperCase();

/** A scanned or fully typed code names one product. */
export const findByCode = <Item extends Findable>(
  items: Item[],
  text: string,
) => {
  const wanted = code(text);
  return wanted
    ? items.find((item) => item.barcode === wanted || item.sku === wanted)
    : undefined;
};

export function findByText<Item extends Findable>(items: Item[], text: string) {
  const wanted = searchText(text.trim());
  if (!wanted) return [];
  return items.filter(
    (item) =>
      searchText(item.name).includes(wanted) ||
      searchText(item.sku).includes(wanted) ||
      item.barcode?.toLowerCase().includes(wanted),
  );
}
