import { prisma } from '../config/prisma.js';
import { eventRepository, serializeEvent, type SerializedEvent } from '../repositories/event.repository.js';
import { AppError } from '../utils/errors.js';
import {
  computeUpdatedAvailableSeats,
  type CreateEventInput,
  type SearchEventsInput,
  type UpdateEventInput,
} from '../validators/event.validator.js';

export interface PaginatedEvents {
  events: SerializedEvent[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const eventService = {
  async listUpcoming(page: number, limit: number): Promise<PaginatedEvents> {
    const { events, total } = await eventRepository.findUpcoming(page, limit);
    return {
      events: events.map(serializeEvent),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async searchEvents(filters: SearchEventsInput): Promise<PaginatedEvents> {
    const { events, total } = await eventRepository.searchUpcoming(filters);
    return {
      events: events.map(serializeEvent),
      pagination: {
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / filters.limit)),
      },
    };
  },

  async getById(id: string): Promise<SerializedEvent> {
    const event = await eventRepository.findById(id);
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
    }
    return serializeEvent(event);
  },

  async createEvent(input: CreateEventInput): Promise<SerializedEvent> {
    const existing = await eventRepository.findByEventCode(input.eventCode);
    if (existing) {
      throw new AppError(409, 'DUPLICATE_EVENT_CODE', 'An event with this event code already exists');
    }

    const created = await eventRepository.create(input);
    return serializeEvent(created);
  },

  async updateEvent(id: string, input: UpdateEventInput): Promise<SerializedEvent> {
    const updated = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Event" WHERE id = ${id} FOR UPDATE`;
      const existing = await tx.event.findUnique({ where: { id } });
      if (!existing) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
      }

      if (input.eventCode && input.eventCode !== existing.eventCode) {
        const duplicate = await tx.event.findUnique({ where: { eventCode: input.eventCode } });
        if (duplicate) {
          throw new AppError(409, 'DUPLICATE_EVENT_CODE', 'An event with this event code already exists');
        }
      }

      let nextAvailableSeats = existing.availableSeats;
      const nextTotalSeats = input.totalSeats ?? existing.totalSeats;
      if (input.totalSeats !== undefined) {
        nextAvailableSeats = computeUpdatedAvailableSeats(
          existing.totalSeats,
          existing.availableSeats,
          input.totalSeats,
        );
      }

      return tx.event.update({
        where: { id },
        data: {
          ...(input.eventCode !== undefined ? { eventCode: input.eventCode } : {}),
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.venue !== undefined ? { venue: input.venue } : {}),
          ...(input.category !== undefined ? { category: input.category } : {}),
          ...(input.eventDate !== undefined ? { eventDate: input.eventDate } : {}),
          ...(input.ticketPrice !== undefined ? { ticketPrice: input.ticketPrice } : {}),
          ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl ?? null } : {}),
          totalSeats: nextTotalSeats,
          availableSeats: nextAvailableSeats,
        },
      });
    });

    return serializeEvent(updated);
  },

  async deleteEvent(id: string): Promise<void> {
    const existing = await eventRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
    }

    const bookingCount = await eventRepository.countBookings(id);
    if (bookingCount > 0) {
      throw new AppError(
        409,
        'EVENT_HAS_BOOKINGS',
        'Cannot delete an event that has existing booking history',
      );
    }

    await eventRepository.deleteById(id);
  },

  async addSeats(id: string, seats: number): Promise<SerializedEvent> {
    const updated = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Event" WHERE id = ${id} FOR UPDATE`;
      const existing = await tx.event.findUnique({ where: { id } });
      if (!existing) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
      }

      return tx.event.update({
        where: { id },
        data: {
          totalSeats: { increment: seats },
          availableSeats: { increment: seats },
        },
      });
    });

    return serializeEvent(updated);
  },

  async getAdminOverview() {
    return eventRepository.getAdminOverview();
  },
};
