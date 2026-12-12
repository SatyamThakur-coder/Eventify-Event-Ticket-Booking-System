import { describe, it, expect } from 'vitest';
import {
  createEventSchema,
  addSeatsSchema,
  computeUpdatedAvailableSeats,
} from '../../src/validators/event.validator.js';

describe('Event Validation & Seat Math (Unit)', () => {
  it('accepts valid event creation payload', () => {
    const parsed = createEventSchema.parse({
      eventCode: 'EVT-2026-01',
      name: 'Synthwave Night',
      description: 'Live electronic concert in downtown arena.',
      venue: 'Metro Arena',
      category: 'Music',
      eventDate: new Date(Date.now() + 86400000).toISOString(),
      ticketPrice: 49.99,
      totalSeats: 200,
    });

    expect(parsed.eventCode).toBe('EVT-2026-01');
    expect(parsed.totalSeats).toBe(200);
  });

  it('rejects non-integer or non-positive seats on add-seats', () => {
    expect(() => addSeatsSchema.parse({ seats: 0 })).toThrow();
    expect(() => addSeatsSchema.parse({ seats: -5 })).toThrow();
    expect(() => addSeatsSchema.parse({ seats: 2.5 })).toThrow();
    expect(addSeatsSchema.parse({ seats: 25 }).seats).toBe(25);
  });

  it('computes updated availableSeats consistently and rejects reducing below booked seats', () => {
    // 100 total, 60 available => 40 booked
    expect(computeUpdatedAvailableSeats(100, 60, 120)).toBe(80);
    expect(computeUpdatedAvailableSeats(100, 60, 40)).toBe(0);
    expect(() => computeUpdatedAvailableSeats(100, 60, 39)).toThrow();
  });
});
