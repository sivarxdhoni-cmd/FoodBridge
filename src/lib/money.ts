/** All money is stored as integer paise (1 rupee = 100 paise). */

export function formatPaise(paise: number): string {
  const neg = paise < 0;
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const rem = abs % 100;
  const rs = rupees.toLocaleString('en-IN');
  return `${neg ? '-' : ''}₹${rs}${rem ? '.' + String(rem).padStart(2, '0') : ''}`;
}

/** Parse a user-typed rupee string ("120", "120.5", "₹1,200.75") to integer paise. Returns null if invalid. */
export function parseRupeesToPaise(input: string): number | null {
  const s = input.trim().replace(/^₹\s*/, '').replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [r, f = ''] = s.split('.');
  return parseInt(r, 10) * 100 + parseInt((f + '00').slice(0, 2), 10);
}

export function discountPercent(originalPaise: number, pricePaise: number): number {
  if (originalPaise <= 0) return 0;
  return Math.round(((originalPaise - pricePaise) * 100) / originalPaise);
}

export const sumBy = <T,>(items: T[], f: (t: T) => number): number => items.reduce((a, t) => a + f(t), 0);
