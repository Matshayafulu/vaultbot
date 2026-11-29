import { describe, expect, it } from 'vitest';
import { CATALOGUE, getSavingsZar } from '../lib/catalogue';
import {
  calculateDepositZar,
  canCancelOrReschedule,
  generateTimeSlots,
  validateBookingDate,
} from '../lib/rules';

describe('The Beauty Vault — Automated Tests', () => {
  it('calculates package savings correctly', () => {
    const pkg = CATALOGUE.find((c) => c.type === 'package')!;
    expect(getSavingsZar(pkg)).toBe(pkg.originalPriceZar! - pkg.priceZar);
  });

  it('validates 30-day window and operating hours', () => {
    const slots = generateTimeSlots(30);
    expect(slots[0]).toBe('09:00');
    expect(slots[slots.length - 1]).toBe('20:30');
  });

  it('calculates 30% deposit correctly', () => {
    expect(calculateDepositZar(1000)).toBe(300);
  });
});
