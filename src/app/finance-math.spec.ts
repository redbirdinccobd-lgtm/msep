import { describe, it, expect } from 'vitest';
import {
  addMoney,
  subMoney,
  mulMoney,
  pctMoney,
  sumMoney,
  calculateExactQuoteTotals,
  makeIdempotencyKey,
  sanitizeIdempotencyId,
} from './finance-math';

describe('finance-math (exact poisha arithmetic)', () => {
  it('avoids IEEE-754 floating-point drift on addition and subtraction', () => {
    expect(addMoney(0.1, 0.2)).toBe(0.3);
    expect(subMoney(100.3, 100.1)).toBe(0.2);
    expect(sumMoney([19.99, 0.01, 10.1, 20.2])).toBe(50.3);
  });

  it('multiplies fractional quantities and computes VAT accurately', () => {
    expect(mulMoney(125.5, 3)).toBe(376.5);
    expect(pctMoney(1000, 7.5)).toBe(75);
    expect(pctMoney(333.33, 5)).toBe(16.67);
  });

  it('computes exact quotation breakdown and clamps discount & balanceDue', () => {
    const res = calculateExactQuoteTotals({
      items: [
        { quantity: 2, unitRate: 1500.5 },
        { quantity: 3, unitRate: 200.25 },
      ],
      laborCharge: 500,
      transportCharge: 250,
      additionalExpense: 0,
      discount: 100,
      vatPercent: 5,
      advanceAmount: 1000,
    });
    expect(res.materialsSubtotal).toBe(3601.75);
    expect(res.gross).toBe(4351.75);
    expect(res.taxable).toBe(4251.75);
    expect(res.vatAmount).toBe(212.59);
    expect(res.grandTotal).toBe(4464.34);
    expect(res.balanceDue).toBe(3464.34);
  });

  it('clamps discount exceeding gross and advance exceeding grandTotal', () => {
    const res = calculateExactQuoteTotals({
      items: [{ quantity: 1, unitRate: 500 }],
      laborCharge: 0,
      transportCharge: 0,
      additionalExpense: 0,
      discount: 9999,
      vatPercent: 15,
      advanceAmount: 500,
    });
    expect(res.discount).toBe(500);
    expect(res.taxable).toBe(0);
    expect(res.grandTotal).toBe(0);
    expect(res.balanceDue).toBe(0);
  });

  it('generates and sanitizes valid Firestore-safe idempotency keys', () => {
    const key = makeIdempotencyKey('PAY');
    expect(key).toMatch(/^PAY-[A-Z0-9]+$/);
    expect(sanitizeIdempotencyId('abc/def:ghi jkl')).toBe('abc-def-ghi-jkl');
  });
});
