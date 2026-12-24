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

/**
 * A number we can reach a guest on. Vietnamese numbers come first, typed any usual way: 0912 345 678, 0912.345.678,
 * +84 912 345 678. Other countries' numbers start with + (or 00) and the country code: +1 415 555 2671.
 */
export function isGuestPhone(value: string): boolean {
  const typed = value.trim().replace(/[\s.()-]/g, "").replace(/^00/, "+");
  const phone = typed.replace(/^\+?84(?=0?[2-9])0?/, "0");
  return /^0[35789]\d{8}$/.test(phone) || /^02\d{9}$/.test(phone) || /^\+(?!84)[1-9]\d{7,14}$/.test(typed);
}

/** Looser, for forms that only need a number to call back: any country's, with or without the code */
export function isPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return /^[\d\s+().-]+$/.test(value.trim()) && digits.length >= 8 && digits.length <= 15;
}
