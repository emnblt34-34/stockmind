export const CATEGORY_NAME_MAX = 100;

type NameResult = { ok: true; name: string } | { ok: false; message: string };

// Case-insensitive uniqueness stays in PostgreSQL (Turkish locale index).
export function normalizeCategoryName(input: unknown): NameResult {
  if (typeof input !== "string")
    return { ok: false, message: "Kategori adını yazın." };
  const name = input.normalize("NFC").replace(/\s+/gu, " ").trim();
  if (!name) return { ok: false, message: "Kategori adını yazın." };
  // Invisible characters would make two names look identical.
  if (/[\p{Cc}\p{Cf}\p{Cs}]/u.test(name))
    return {
      ok: false,
      message: "Kategori adında görünmeyen veya geçersiz karakter var.",
    };
  // PostgreSQL counts code points, not UTF-16 units.
  if ([...name].length > CATEGORY_NAME_MAX)
    return {
      ok: false,
      message: `Kategori adı en fazla ${CATEGORY_NAME_MAX} karakter olabilir.`,
    };
  return { ok: true, name };
}
