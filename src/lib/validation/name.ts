type NameResult = { ok: true; name: string } | { ok: false; message: string };

/** `subject` starts the Turkish messages, e.g. "Kategori" or "Ürün". */
export function normalizeName(
  input: unknown,
  subject: string,
  max: number,
): NameResult {
  const missing = { ok: false, message: `${subject} adını yazın.` } as const;
  if (typeof input !== "string") return missing;
  const name = input.normalize("NFC").replace(/\s+/gu, " ").trim();
  if (!name) return missing;
  // Invisible characters would make two names look identical.
  if (/[\p{Cc}\p{Cf}\p{Cs}]/u.test(name))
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
