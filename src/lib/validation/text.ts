import { cleanText, hasHiddenCharacter } from "./name";

type TextResult =
  | { ok: true; value: string | null }
  | { ok: false; message: string };

/** An optional text field; nothing typed is stored as null. */
export function parseOptionalText(
  input: unknown,
  subject: string,
  max: number,
): TextResult {
  const value = typeof input === "string" ? cleanText(input) : "";
  if (!value) return { ok: true, value: null };
  if (hasHiddenCharacter(value))
    return {
      ok: false,
      message: `${subject} alanında görünmeyen veya geçersiz karakter var.`,
    };
  // PostgreSQL counts code points, not UTF-16 units.
  if ([...value].length > max)
    return {
      ok: false,
      message: `${subject} en fazla ${max} karakter olabilir.`,
    };
  return { ok: true, value };
}

export function parsePhone(input: unknown): TextResult {
  const text = parseOptionalText(input, "Telefon", 30);
  if (!text.ok || text.value === null) return text;
  return /^\+?[0-9 ()-]{5,30}$/.test(text.value)
    ? text
    : {
        ok: false,
        message:
          "Telefonu rakamlarla yazın; boşluk, tire, parantez ve baştaki + kullanılabilir.",
      };
}

export function parseEmail(input: unknown): TextResult {
  const text = parseOptionalText(input, "E-posta", 254);
  if (!text.ok || text.value === null) return text;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.value)
    ? text
    : { ok: false, message: "E-postayı ad@ornek.com biçiminde yazın." };
}
