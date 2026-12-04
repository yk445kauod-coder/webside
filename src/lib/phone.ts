/** Egyptian mobile (01xxxxxxxxx) or an international number; returns the cleaned number or "" when invalid. */
export function cleanPhone(raw: string): string {
  const d = raw.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/[\s().-]/g, "");
  if (/^01[0125]\d{8}$/.test(d)) return d;
  if (/^\+\d{9,15}$/.test(d) && !/^\+0/.test(d)) return d;
  if (/^00\d{9,15}$/.test(d)) return "+" + d.slice(2);
  return "";
}
