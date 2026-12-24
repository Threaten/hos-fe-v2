/**
 * The checks every form does on a guest's name and phone number. The CMS has the same rules
 * (be: src/fields/guest.ts); change both together.
 */
export const NAME_MAX = 120;

/** At least two characters, one of them a letter: "An" and "Vy" are full names */
export function isName(value: string): boolean {
  const name = value.normalize("NFC").replace(/\s+/g, " ").trim();
  return name.length >= 2 && name.length <= NAME_MAX && /\p{L}/u.test(name);
}

/** A Vietnamese number, mobile or landline, typed any usual way: 0912 345 678, 0912.345.678, +84 912 345 678 */
export function isVietnamesePhone(value: string): boolean {
  const phone = value.trim().replace(/[\s.()-]/g, "").replace(/^(?:\+|00)?84(?=0?[2-9])0?/, "0");
  return /^0[35789]\d{8}$/.test(phone) || /^02\d{9}$/.test(phone);
}

/** Any country's number: only used where a guest abroad must be able to write to us */
export function isPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return /^[\d\s+().-]+$/.test(value.trim()) && digits.length >= 8 && digits.length <= 15;
}
