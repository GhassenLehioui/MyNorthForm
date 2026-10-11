export function normalizeTunisianPhone(phone: string): string | null {
  const compact = phone.replace(/[\s()-]/g, '');
  const digits = compact.startsWith('+216')
    ? compact.slice(4)
    : compact.startsWith('00216')
      ? compact.slice(5)
      : compact.startsWith('216') && compact.length === 11
        ? compact.slice(3)
        : compact;

  return /^[2-9]\d{7}$/.test(digits) ? digits : null;
}
