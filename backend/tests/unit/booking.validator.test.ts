import { describe, it, expect } from 'vitest';
import { bookTicketsSchema, calculateBookingTotalPrice } from '../../src/validators/booking.validator.js';

describe('Booking Validation & Pricing (Unit)', () => {
  it('accepts positive whole integer ticket quantities', () => {
    expect(bookTicketsSchema.parse({ tickets: 1 }).tickets).toBe(1);
    expect(bookTicketsSchema.parse({ tickets: 5 }).tickets).toBe(5);
  });

  it('rejects zero, negative, and decimal ticket quantities', () => {
    expect(() => bookTicketsSchema.parse({ tickets: 0 })).toThrow();
    expect(() => bookTicketsSchema.parse({ tickets: -3 })).toThrow();
    expect(() => bookTicketsSchema.parse({ tickets: 1.5 })).toThrow();
    expect(() => bookTicketsSchema.parse({ tickets: '2' })).toThrow();
  });

  it('calculates exact totalPrice rounded to 2 decimal places', () => {
    expect(calculateBookingTotalPrice(49.99, 3)).toBe(149.97);
    expect(calculateBookingTotalPrice(19.95, 2)).toBe(39.9);
  });
});
