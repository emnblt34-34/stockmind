import { normalizeName } from "../validation/name";

export const CATEGORY_NAME_MAX = 100;

// Case-insensitive uniqueness stays in PostgreSQL (Turkish locale index).
export function normalizeCategoryName(input: unknown) {
  return normalizeName(input, "Kategori", CATEGORY_NAME_MAX);
}
