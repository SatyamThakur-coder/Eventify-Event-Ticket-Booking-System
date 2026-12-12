import { prisma } from '../config/prisma.js';
import {
  bookingRepository,
  serializeBooking,
  type SerializedBooking,
} from '../repositories/booking.repository.js';
import { calculateBookingTotalPrice } from '../validators/booking.validator.js';
import { AppError } from '../utils/errors.js';

export const bookingService = {
  async bookTickets(userId: string, eventId: string, tickets: number): Promise<SerializedBooking> {
    const booking = await prisma.$transaction(async (tx) => {
      // Lock the target event row to serialize concurrent booking modifications
      await tx.$queryRaw`SELECT id FROM "Event" WHERE id = ${eventId} FOR UPDATE`;

      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
      }

      if (event.eventDate <= new Date()) {
        throw new AppError(
          400,
          'EVENT_ALREADY_STARTED',
          'Cannot book tickets for an event that has already started',
        );
      }

      // Atomic conditional decrement ensures availableSeats never drops below zero
      const updatedRows = await tx.$executeRaw`
        UPDATE "Event"
        SET "availableSeats" = "availableSeats" - ${tickets},
            "updatedAt" = NOW()
        WHERE "id" = ${eventId}
          AND "availableSeats" >= ${tickets}
      `;

      if (updatedRows === 0) {
        throw new AppError(409, 'INSUFFICIENT_SEATS', 'Insufficient seats available');
      }

      const totalPrice = calculateBookingTotalPrice(Number(event.ticketPrice), tickets);

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          status: 'CONFIRMED',
        },
        include: { event: true },
      });
    });

    return serializeBooking(booking);
  },

  async getUserBookings(userId: string): Promise<SerializedBooking[]> {
    const bookings = await bookingRepository.findByUserId(userId);
    return bookings.map(serializeBooking);
  },

  async cancelBooking(userId: string, bookingId: string): Promise<SerializedBooking> {
    const cancelled = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Booking" WHERE id = ${bookingId} FOR UPDATE`;

      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
      }

      if (booking.userId !== userId) {
        throw new AppError(403, 'FORBIDDEN', 'You can only cancel your own bookings');
      }

      if (booking.status === 'CANCELLED') {
        throw new AppError(409, 'BOOKING_ALREADY_CANCELLED', 'Booking has already been cancelled');
      }

      if (booking.event.eventDate <= new Date()) {
        throw new AppError(
          400,
          'EVENT_ALREADY_STARTED',
          'Cannot cancel tickets after the event has started',
        );
      }

      await tx.$queryRaw`SELECT id FROM "Event" WHERE id = ${booking.eventId} FOR UPDATE`;

      await tx.event.update({
        where: { id: booking.eventId },
        data: {
          availableSeats: { increment: booking.tickets },
        },
      });

      return tx.booking.update({
        where: { id: bookingId },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
        },
        include: { event: true },
      });
    });

    return serializeBooking(cancelled);
  },
};
