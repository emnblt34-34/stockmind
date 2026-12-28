/** One form for equal-looking text: NFC, single spaces, no outer space. */
export const cleanText = (input: string) =>
  input.normalize("NFC").replace(/\s+/gu, " ").trim();

// Invisible characters would make two texts look identical.
export const hasHiddenCharacter = (text: string) =>
  /[\p{Cc}\p{Cf}\p{Cs}]/u.test(text);

type NameResult = { ok: true; name: string } | { ok: false; message: string };

/** `subject` starts the Turkish messages, e.g. "Kategori" or "Ürün". */
export function normalizeName(
  input: unknown,
  subject: string,
  max: number,
): NameResult {
  const missing = { ok: false, message: `${subject} adını yazın.` } as const;
  if (typeof input !== "string") return missing;
  const name = cleanText(input);
  if (!name) return missing;
  if (hasHiddenCharacter(name))
    return {
      ok: false,
      message: `${subject} adında görünmeyen veya geçersiz karakter var.`,
    };
  // PostgreSQL counts code points, not UTF-16 units.
  if ([...name].length > max)
    return {
      ok: false,
      message: `${subject} adı en fazla ${max} karakter olabilir.`,
    };
  return { ok: true, name };
}
