import { normalizeName } from "../validation/name";
import { parseEmail, parseOptionalText, parsePhone } from "../validation/text";

export const SUPPLIER_NAME_MAX = 150;
export const NOTE_MAX = 500;

export const supplierFields = [
  "name",
  "contact",
  "phone",
  "email",
  "note",
] as const;
export type SupplierField = (typeof supplierFields)[number];
export type SupplierErrors = Partial<Record<SupplierField, string>>;
export type SupplierInput = {
  name: string;
  contact: string | null;
  phone: string | null;
  email: string | null;
  note: string | null;
};

export function parseSupplier(
  raw: Partial<Record<SupplierField, unknown>>,
):
  | { ok: true; supplier: SupplierInput }
  | { ok: false; errors: SupplierErrors } {
  const name = normalizeName(raw.name, "Tedarikçi", SUPPLIER_NAME_MAX);
  const contact = parseOptionalText(raw.contact, "Yetkili kişi", 150);
  const phone = parsePhone(raw.phone);
  const email = parseEmail(raw.email);
  const note = parseOptionalText(raw.note, "Not", NOTE_MAX);
  if (name.ok && contact.ok && phone.ok && email.ok && note.ok)
    return {
      ok: true,
      supplier: {
        name: name.name,
        contact: contact.value,
        phone: phone.value,
        email: email.value,
        note: note.value,
      },
    };
  const errors: SupplierErrors = {};
  if (!name.ok) errors.name = name.message;
  if (!contact.ok) errors.contact = contact.message;
  if (!phone.ok) errors.phone = phone.message;
  if (!email.ok) errors.email = email.message;
  if (!note.ok) errors.note = note.message;
  return { ok: false, errors };
}
