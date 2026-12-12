import type { Booking, BookingStatus, Event } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { serializeEvent, type SerializedEvent } from './event.repository.js';

export interface SerializedBooking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
  event?: SerializedEvent;
}

export function serializeBooking(booking: Booking & { event?: Event }): SerializedBooking {
  return {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    totalPrice: Number(booking.totalPrice),
    status: booking.status,
    bookedAt: booking.bookedAt,
    cancelledAt: booking.cancelledAt,
    ...(booking.event ? { event: serializeEvent(booking.event) } : {}),
  };
}

export const bookingRepository = {
  async findByUserId(userId: string) {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  },
};
