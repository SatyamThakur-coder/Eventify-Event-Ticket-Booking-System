import { z } from 'zod';
import { AppError } from '../utils/errors.js';
import { sanitizeText } from '../utils/sanitize.js';

export const createEventSchema = z.object({
  eventCode: z
    .string()
    .transform(sanitizeText)
    .pipe(z.string().min(2, 'Event code must be at least 2 characters').max(40)),
  name: z
    .string()
    .transform(sanitizeText)
    .pipe(z.string().min(3, 'Event name must be at least 3 characters').max(150)),
  description: z
    .string()
    .transform(sanitizeText)
    .pipe(z.string().min(5, 'Description must be at least 5 characters').max(2000)),
  venue: z
    .string()
    .transform(sanitizeText)
    .pipe(z.string().min(2, 'Venue must be at least 2 characters').max(150)),
  category: z
    .string()
    .transform(sanitizeText)
    .pipe(z.string().min(2, 'Category must be at least 2 characters').max(60)),
  eventDate: z.coerce.date().refine((d) => !Number.isNaN(d.getTime()), 'Invalid event date'),
  ticketPrice: z.coerce.number().min(0, 'Ticket price cannot be negative'),
  totalSeats: z.coerce
    .number()
    .int('Total seats must be a whole number')
    .min(1, 'Total seats must be at least 1'),
  imageUrl: z
    .string()
    .trim()
    .url('Image URL must be a valid URL')
    .optional()
    .or(z.literal('').transform(() => undefined)),
});

export const updateEventSchema = createEventSchema.partial();

export const addSeatsSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'Seats must be a whole number' })
    .int('Seats must be a whole number')
    .min(1, 'Seats to add must be at least 1'),
});

export const searchEventsSchema = z.object({
  q: z.string().trim().optional(),
  name: z.string().trim().optional(),
  venue: z.string().trim().optional(),
  category: z.string().trim().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(9),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(9),
});

export function computeUpdatedAvailableSeats(
  currentTotalSeats: number,
  currentAvailableSeats: number,
  newTotalSeats: number,
): number {
  const bookedSeats = currentTotalSeats - currentAvailableSeats;
  if (newTotalSeats < bookedSeats) {
    throw new AppError(
      409,
      'INVALID_SEAT_CAPACITY',
      `Cannot reduce total seats below ${bookedSeats} already booked seats`,
    );
  }
  return newTotalSeats - bookedSeats;
}

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
