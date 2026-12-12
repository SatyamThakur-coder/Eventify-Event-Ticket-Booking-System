import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Ticket quantity must be a whole number' })
    .int('Ticket quantity must be a whole number')
    .min(1, 'Ticket quantity must be at least 1'),
});

export function calculateBookingTotalPrice(ticketPrice: number, tickets: number): number {
  return Math.round(ticketPrice * tickets * 100) / 100;
}

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
