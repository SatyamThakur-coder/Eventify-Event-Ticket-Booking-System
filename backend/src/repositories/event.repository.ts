import type { Event, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import type { CreateEventInput, SearchEventsInput } from '../validators/event.validator.js';

export interface SerializedEvent {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  eventDate: Date;
  ticketPrice: number;
  totalSeats: number;
  availableSeats: number;
  imageUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export function serializeEvent(event: Event): SerializedEvent {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    description: event.description,
    venue: event.venue,
    category: event.category,
    eventDate: event.eventDate,
    ticketPrice: Number(event.ticketPrice),
    totalSeats: event.totalSeats,
    availableSeats: event.availableSeats,
    imageUrl: event.imageUrl,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

export const eventRepository = {
  async findById(id: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { id } });
  },

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { eventCode } });
  },

  async create(input: CreateEventInput): Promise<Event> {
    return prisma.event.create({
      data: {
        eventCode: input.eventCode,
        name: input.name,
        description: input.description,
        venue: input.venue,
        category: input.category,
        eventDate: input.eventDate,
        ticketPrice: input.ticketPrice,
        totalSeats: input.totalSeats,
        availableSeats: input.totalSeats,
        imageUrl: input.imageUrl ?? null,
      },
    });
  },

  async findUpcoming(page: number, limit: number): Promise<{ events: Event[]; total: number }> {
    const now = new Date();
    const where: Prisma.EventWhereInput = { eventDate: { gt: now } };
    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        orderBy: { eventDate: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.event.count({ where }),
    ]);
    return { events, total };
  },

  async searchUpcoming(filters: SearchEventsInput): Promise<{ events: Event[]; total: number }> {
    const now = new Date();
    const dateFilter: Prisma.DateTimeFilter = { gt: now };
    if (filters.startDate && filters.startDate > now) {
      dateFilter.gte = filters.startDate;
    }
    if (filters.endDate) {
      dateFilter.lte = filters.endDate;
    }

    const priceFilter: Prisma.DecimalFilter = {};
    if (filters.minPrice !== undefined) {
      priceFilter.gte = filters.minPrice;
    }
    if (filters.maxPrice !== undefined) {
      priceFilter.lte = filters.maxPrice;
    }

    const andConditions: Prisma.EventWhereInput[] = [{ eventDate: dateFilter }];

    if (filters.q) {
      andConditions.push({
        OR: [
          { name: { contains: filters.q, mode: 'insensitive' } },
          { description: { contains: filters.q, mode: 'insensitive' } },
          { venue: { contains: filters.q, mode: 'insensitive' } },
          { category: { contains: filters.q, mode: 'insensitive' } },
        ],
      });
    }
    if (filters.name) {
      andConditions.push({ name: { contains: filters.name, mode: 'insensitive' } });
    }
    if (filters.venue) {
      andConditions.push({ venue: { contains: filters.venue, mode: 'insensitive' } });
    }
    if (filters.category) {
      andConditions.push({ category: { contains: filters.category, mode: 'insensitive' } });
    }
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      andConditions.push({ ticketPrice: priceFilter });
    }

    const where: Prisma.EventWhereInput = { AND: andConditions };
    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        orderBy: { eventDate: 'asc' },
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit,
      }),
      prisma.event.count({ where }),
    ]);

    return { events, total };
  },

  async countBookings(eventId: string): Promise<number> {
    return prisma.booking.count({ where: { eventId } });
  },

  async deleteById(id: string): Promise<void> {
    await prisma.event.delete({ where: { id } });
  },

  async getAdminOverview() {
    const [events, bookingStats] = await Promise.all([
      prisma.event.findMany({
        orderBy: { eventDate: 'desc' },
        include: { _count: { select: { bookings: true } } },
      }),
      prisma.booking.aggregate({
        where: { status: 'CONFIRMED' },
        _count: { id: true },
        _sum: { tickets: true },
      }),
    ]);

    const totalBookingsCount = await prisma.booking.count();

    return {
      stats: {
        totalEvents: events.length,
        totalBookings: totalBookingsCount,
        totalTicketsBooked: bookingStats._sum.tickets ?? 0,
      },
      events: events.map((e) => ({
        ...serializeEvent(e),
        bookingCount: e._count.bookings,
      })),
    };
  },
};
