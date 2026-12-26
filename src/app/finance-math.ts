/**
 * Exact decimal money arithmetic using integer poisha (1 BDT = 100 poisha).
 * Eliminates IEEE-754 floating-point drift in financial totals, VAT, discounts, and ledgers.
 */

export function toPoisha(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

export function fromPoisha(poisha: number): number {
  if (!Number.isFinite(poisha)) return 0;
  return Math.round(poisha) / 100;
}

export function roundMoney(value: unknown): number {
  return fromPoisha(toPoisha(value));
}

export function addMoney(a: number, b: number): number {
  return fromPoisha(toPoisha(a) + toPoisha(b));
}

export function subMoney(a: number, b: number): number {
  return fromPoisha(toPoisha(a) - toPoisha(b));
}

export function mulMoney(unitRate: number, qty: number): number {
  const rateP = toPoisha(unitRate);
  const safeQty = Number.isFinite(Number(qty)) ? Number(qty) : 0;
  return fromPoisha(Math.round(rateP * safeQty));
}

export function pctMoney(base: number, percent: number): number {
  const baseP = toPoisha(base);
  const safePct = Number.isFinite(Number(percent)) ? Number(percent) : 0;
  return fromPoisha(Math.round((baseP * safePct) / 100));
}

export function sumMoney(values: readonly number[]): number {
  let totalP = 0;
  for (const v of values) totalP += toPoisha(v);
  return fromPoisha(totalP);
}

export interface ExactQuoteInput {
  items: readonly { quantity: number; unitRate: number }[];
  laborCharge: number;
  transportCharge: number;
  additionalExpense: number;
  discount: number;
  vatPercent: number;
  advanceAmount: number;
}

export interface ExactQuoteBreakdown {
  materialsSubtotal: number;
  gross: number;
  discount: number;
  taxable: number;
  vatAmount: number;
  grandTotal: number;
  advance: number;
  balanceDue: number;
}

export function calculateExactQuoteTotals(q: ExactQuoteInput): ExactQuoteBreakdown {
  let materialsP = 0;
  for (const item of q.items) {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const rateP = Math.max(0, toPoisha(item.unitRate));
    materialsP += Math.round(rateP * qty);
  }
  const laborP = Math.max(0, toPoisha(q.laborCharge));
  const transportP = Math.max(0, toPoisha(q.transportCharge));
  const extraP = Math.max(0, toPoisha(q.additionalExpense));
  const grossP = materialsP + laborP + transportP + extraP;

  const rawDiscountP = Math.max(0, toPoisha(q.discount));
  const discountP = Math.min(grossP, rawDiscountP);
  const taxableP = Math.max(0, grossP - discountP);

  const safeVatPct = Math.max(0, Math.min(100, Number(q.vatPercent) || 0));
  const vatP = Math.round((taxableP * safeVatPct) / 100);
  const grandTotalP = taxableP + vatP;

  const advanceP = Math.max(0, toPoisha(q.advanceAmount));
  const balanceDueP = Math.max(0, grandTotalP - advanceP);

  return {
    materialsSubtotal: fromPoisha(materialsP),
    gross: fromPoisha(grossP),
    discount: fromPoisha(discountP),
    taxable: fromPoisha(taxableP),
    vatAmount: fromPoisha(vatP),
    grandTotal: fromPoisha(grandTotalP),
    advance: fromPoisha(advanceP),
    balanceDue: fromPoisha(balanceDueP),
  };
}

export function makeIdempotencyKey(prefix = 'FIN'): string {
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').toUpperCase().slice(0, 12) || 'FIN';
  const rand = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 16).toUpperCase()
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`.toUpperCase();
  return `${safePrefix}-${rand}`;
}

export function sanitizeIdempotencyId(key: string): string {
  const cleaned = key.trim().replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 120);
  return cleaned || makeIdempotencyKey('FIN');
}
