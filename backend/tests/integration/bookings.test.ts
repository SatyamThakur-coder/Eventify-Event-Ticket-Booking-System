import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import '../helpers/db.js';
import { resetDatabase, testPrisma } from '../helpers/db.js';
import { createApp } from '../../src/app.js';
import { hashPassword } from '../../src/utils/password.js';
import { signToken } from '../../src/utils/jwt.js';

const app = createApp();

describe('Bookings & Cancellations API (Integration)', () => {
  let adminToken: string;
  let userOneToken: string;
  let userOneId: string;
  let userTwoToken: string;

  const futureDate = (daysAhead: number) =>
    new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const pastDate = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

  beforeAll(async () => {
    await testPrisma.$connect();
  });

  beforeEach(async () => {
    await resetDatabase();

    const admin = await testPrisma.user.create({
      data: {
        name: 'Admin',
        email: 'admin@booktest.com',
        passwordHash: await hashPassword('AdminPass123!'),
        role: 'ADMIN',
      },
    });
    adminToken = signToken({ userId: admin.id, email: admin.email, role: 'ADMIN' });

    const userOne = await testPrisma.user.create({
      data: {
        name: 'Alice',
        email: 'alice@booktest.com',
        passwordHash: await hashPassword('UserPass123!'),
        role: 'USER',
      },
    });
    userOneId = userOne.id;
    userOneToken = signToken({ userId: userOne.id, email: userOne.email, role: 'USER' });

    const userTwo = await testPrisma.user.create({
      data: {
        name: 'Bob',
        email: 'bob@booktest.com',
        passwordHash: await hashPassword('UserPass123!'),
        role: 'USER',
      },
    });
    userTwoToken = signToken({ userId: userTwo.id, email: userTwo.email, role: 'USER' });
  });

  afterAll(async () => {
    await resetDatabase();
    await testPrisma.$disconnect();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets transactionally, reduces availableSeats, and calculates totalPrice', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'BK-01',
          name: 'Symphony Live',
          description: 'Classical music night.',
          venue: 'Grand Hall',
          category: 'Music',
          eventDate: futureDate(7),
          ticketPrice: 75.5,
          totalSeats: 100,
          availableSeats: 100,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.booking).toMatchObject({
        userId: userOneId,
        eventId: event.id,
        tickets: 3,
        totalPrice: 226.5,
        status: 'CONFIRMED',
      });

      const updatedEvent = await testPrisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.availableSeats).toBe(97);
    });

    it('preserves original totalPrice on booking even if ticketPrice changes later', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'BK-PRICE',
          name: 'Price Lock Show',
          description: 'Dynamic pricing test.',
          venue: 'Arena',
          category: 'Music',
          eventDate: futureDate(10),
          ticketPrice: 50,
          totalSeats: 50,
          availableSeats: 50,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 2 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.data.booking.totalPrice).toBe(100);

      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 90 });

      const historyRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(historyRes.status).toBe(200);
      expect(historyRes.body.data.bookings[0].totalPrice).toBe(100);
    });

    it('rejects booking when requested tickets exceed availableSeats without modifying seats', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'BK-FULL',
          name: 'Small Club Gig',
          description: 'Intimate show.',
          venue: 'Club X',
          category: 'Music',
          eventDate: futureDate(5),
          ticketPrice: 30,
          totalSeats: 10,
          availableSeats: 2,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(409);
      expect(res.body).toMatchObject({
        success: false,
        error: 'INSUFFICIENT_SEATS',
      });

      const unchanged = await testPrisma.event.findUnique({ where: { id: event.id } });
      expect(unchanged?.availableSeats).toBe(2);
    });

    it('rejects zero, negative, and decimal ticket quantities with 400', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'BK-VAL',
          name: 'Validation Show',
          description: 'Test validation.',
          venue: 'Hall',
          category: 'Arts',
          eventDate: futureDate(5),
          ticketPrice: 20,
          totalSeats: 50,
          availableSeats: 50,
        },
      });

      for (const badQty of [0, -2, 1.5]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userOneToken}`)
          .send({ tickets: badQty });

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('VALIDATION_ERROR');
      }

      const unchanged = await testPrisma.event.findUnique({ where: { id: event.id } });
      expect(unchanged?.availableSeats).toBe(50);
    });

    it('rejects booking for past events without modifying seats', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'BK-PAST',
          name: 'Yesterday Show',
          description: 'Already started.',
          venue: 'Old Hall',
          category: 'Music',
          eventDate: pastDate(1),
          ticketPrice: 25,
          totalSeats: 50,
          availableSeats: 50,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('EVENT_ALREADY_STARTED');

      const unchanged = await testPrisma.event.findUnique({ where: { id: event.id } });
      expect(unchanged?.availableSeats).toBe(50);
    });

    it('prevents overselling under concurrent booking requests', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'BK-RACE',
          name: 'Limited VIP Drop',
          description: 'High contention booking test.',
          venue: 'VIP Lounge',
          category: 'Music',
          eventDate: futureDate(3),
          ticketPrice: 100,
          totalSeats: 5,
          availableSeats: 5,
        },
      });

      // Fire 8 concurrent requests for 2 tickets each (only 2 requests = 4 seats can succeed)
      const requests = Array.from({ length: 8 }, (_, idx) =>
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${idx % 2 === 0 ? userOneToken : userTwoToken}`)
          .send({ tickets: 2 }),
      );

      const responses = await Promise.all(requests);
      const successes = responses.filter((r) => r.status === 201);
      const conflicts = responses.filter((r) => r.status === 409 && r.body.error === 'INSUFFICIENT_SEATS');

      expect(successes).toHaveLength(2);
      expect(conflicts).toHaveLength(6);

      const refreshed = await testPrisma.event.findUnique({ where: { id: event.id } });
      expect(refreshed?.availableSeats).toBe(1);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('returns only the authenticated user booking history with event details', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'BK-HIST',
          name: 'Tech Expo',
          description: 'Expo',
          venue: 'Convention Hall',
          category: 'Technology',
          eventDate: futureDate(8),
          ticketPrice: 60,
          totalSeats: 100,
          availableSeats: 100,
        },
      });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userTwoToken}`)
        .send({ tickets: 1 });

      const userOneRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(userOneRes.status).toBe(200);
      expect(userOneRes.body.data.bookings).toHaveLength(1);
      expect(userOneRes.body.data.bookings[0].event.name).toBe('Tech Expo');
      expect(userOneRes.body.data.bookings[0].tickets).toBe(2);
    });

    it('cancels an upcoming confirmed booking and restores availableSeats', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'BK-CAN',
          name: 'Comedy Night',
          description: 'Standup',
          venue: 'Laugh Club',
          category: 'Comedy',
          eventDate: futureDate(6),
          ticketPrice: 35,
          totalSeats: 40,
          availableSeats: 40,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 4 });

      const bookingId = bookRes.body.data.booking.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.booking.status).toBe('CANCELLED');
      expect(cancelRes.body.data.booking.cancelledAt).not.toBeNull();

      const updatedEvent = await testPrisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.availableSeats).toBe(40);

      // Double cancellation must be rejected and must NOT add seats again
      const doubleCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(doubleCancel.status).toBe(409);
      expect(doubleCancel.body.error).toBe('BOOKING_ALREADY_CANCELLED');

      const eventAfterDouble = await testPrisma.event.findUnique({ where: { id: event.id } });
      expect(eventAfterDouble?.availableSeats).toBe(40);
    });

    it('forbids cancelling another user booking', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'BK-OWN',
          name: 'Owner Check Show',
          description: 'Test',
          venue: 'Arena',
          category: 'Music',
          eventDate: futureDate(6),
          ticketPrice: 50,
          totalSeats: 20,
          availableSeats: 20,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 2 });

      const cancelByOther = await request(app)
        .post(`/api/bookings/${bookRes.body.data.booking.id}/cancel`)
        .set('Authorization', `Bearer ${userTwoToken}`);

      expect(cancelByOther.status).toBe(403);
      expect(cancelByOther.body.error).toBe('FORBIDDEN');
    });

    it('rejects cancellation after the event has started', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'BK-LATE',
          name: 'Started Show',
          description: 'Already started',
          venue: 'Hall',
          category: 'Music',
          eventDate: pastDate(1),
          ticketPrice: 40,
          totalSeats: 20,
          availableSeats: 18,
        },
      });

      const booking = await testPrisma.booking.create({
        data: {
          userId: userOneId,
          eventId: event.id,
          tickets: 2,
          totalPrice: 80,
          status: 'CONFIRMED',
        },
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('EVENT_ALREADY_STARTED');

      const unchanged = await testPrisma.event.findUnique({ where: { id: event.id } });
      expect(unchanged?.availableSeats).toBe(18);
    });
  });
});
