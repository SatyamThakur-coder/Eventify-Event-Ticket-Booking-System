import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import '../helpers/db.js';
import { resetDatabase, testPrisma } from '../helpers/db.js';
import { createApp } from '../../src/app.js';
import { hashPassword } from '../../src/utils/password.js';
import { signToken } from '../../src/utils/jwt.js';

const app = createApp();

describe('Events API (Integration)', () => {
  let adminToken: string;
  let userToken: string;
  let userId: string;

  const futureDate = (daysAhead: number) =>
    new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
  const pastDate = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

  beforeAll(async () => {
    await testPrisma.$connect();
  });

  beforeEach(async () => {
    await resetDatabase();

    const admin = await testPrisma.user.create({
      data: {
        name: 'Admin User',
        email: 'admin@test.com',
        passwordHash: await hashPassword('AdminPass123!'),
        role: 'ADMIN',
      },
    });
    adminToken = signToken({ userId: admin.id, email: admin.email, role: 'ADMIN' });

    const normalUser = await testPrisma.user.create({
      data: {
        name: 'Regular User',
        email: 'user@test.com',
        passwordHash: await hashPassword('UserPass123!'),
        role: 'USER',
      },
    });
    userId = normalUser.id;
    userToken = signToken({ userId: normalUser.id, email: normalUser.email, role: 'USER' });
  });

  afterAll(async () => {
    await resetDatabase();
    await testPrisma.$disconnect();
  });

  describe('POST /api/events', () => {
    it('allows admin to create an event with availableSeats equal to totalSeats', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'TECH-001',
          name: 'Antigravity Summit',
          description: 'Full-day engineering conference.',
          venue: 'Moscone West',
          category: 'Technology',
          eventDate: futureDate(10),
          ticketPrice: 129.5,
          totalSeats: 300,
          imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.event).toMatchObject({
        eventCode: 'TECH-001',
        name: 'Antigravity Summit',
        totalSeats: 300,
        availableSeats: 300,
      });
    });

    it('rejects event creation by normal user with 403', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'TECH-002',
          name: 'Unauthorized Event',
          description: 'Should fail.',
          venue: 'Hall A',
          category: 'Technology',
          eventDate: futureDate(5),
          ticketPrice: 50,
          totalSeats: 100,
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('FORBIDDEN');
    });

    it('rejects duplicate event codes with 409', async () => {
      const payload = {
        eventCode: 'DUP-100',
        name: 'Concert One',
        description: 'First concert.',
        venue: 'Arena 1',
        category: 'Music',
        eventDate: futureDate(5),
        ticketPrice: 40,
        totalSeats: 100,
      };

      await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send(payload);
      const dup = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Concert Two' });

      expect(dup.status).toBe(409);
      expect(dup.body.error).toBe('DUPLICATE_EVENT_CODE');
    });
  });

  describe('PUT /api/events/:id & POST /api/events/:id/add-seats', () => {
    it('updates event details and keeps availableSeats consistent with existing bookings', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'UPD-01',
          name: 'Original Name',
          description: 'Desc',
          venue: 'Venue A',
          category: 'Music',
          eventDate: new Date(futureDate(7)),
          ticketPrice: 50,
          totalSeats: 100,
          availableSeats: 80, // 20 booked
        },
      });

      const okRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Name', totalSeats: 120 });

      expect(okRes.status).toBe(200);
      expect(okRes.body.data.event.name).toBe('Updated Name');
      expect(okRes.body.data.event.totalSeats).toBe(120);
      expect(okRes.body.data.event.availableSeats).toBe(100);

      const badRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ totalSeats: 10 }); // less than 20 booked

      expect(badRes.status).toBe(409);
      expect(badRes.body.error).toBe('INVALID_SEAT_CAPACITY');
    });

    it('adds seats transactionally as admin', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'SEAT-01',
          name: 'Workshop',
          description: 'Hands-on workshop.',
          venue: 'Lab 1',
          category: 'Workshop',
          eventDate: new Date(futureDate(3)),
          ticketPrice: 25,
          totalSeats: 50,
          availableSeats: 10,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.data.event.totalSeats).toBe(100);
      expect(res.body.data.event.availableSeats).toBe(60);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('deletes an event with no bookings', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'DEL-01',
          name: 'Empty Event',
          description: 'No bookings.',
          venue: 'Room 1',
          category: 'Community',
          eventDate: new Date(futureDate(4)),
          ticketPrice: 10,
          totalSeats: 20,
          availableSeats: 20,
        },
      });

      const res = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('rejects deletion when bookings exist to preserve booking history', async () => {
      const event = await testPrisma.event.create({
        data: {
          eventCode: 'DEL-02',
          name: 'Booked Event',
          description: 'Has bookings.',
          venue: 'Room 2',
          category: 'Community',
          eventDate: new Date(futureDate(4)),
          ticketPrice: 20,
          totalSeats: 20,
          availableSeats: 18,
        },
      });
      await testPrisma.booking.create({
        data: {
          userId,
          eventId: event.id,
          tickets: 2,
          totalPrice: 40,
          status: 'CONFIRMED',
        },
      });

      const res = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(409);
      expect(res.body.error).toBe('EVENT_HAS_BOOKINGS');
    });
  });

  describe('GET /api/events & GET /api/events/search', () => {
    beforeEach(async () => {
      await testPrisma.event.createMany({
        data: [
          {
            eventCode: 'PAST-1',
            name: 'Past Show',
            description: 'Already happened',
            venue: 'Old Theater',
            category: 'Music',
            eventDate: new Date(pastDate(2)),
            ticketPrice: 30,
            totalSeats: 100,
            availableSeats: 50,
          },
          {
            eventCode: 'UP-1',
            name: 'Neon Jazz Night',
            description: 'Smooth jazz',
            venue: 'Blue Note Club',
            category: 'Music',
            eventDate: new Date(futureDate(5)),
            ticketPrice: 45,
            totalSeats: 100,
            availableSeats: 90,
          },
          {
            eventCode: 'UP-2',
            name: 'AI Builders Conf',
            description: 'Developers unite',
            venue: 'Grand Convention Center',
            category: 'Technology',
            eventDate: new Date(futureDate(15)),
            ticketPrice: 199,
            totalSeats: 500,
            availableSeats: 400,
          },
          {
            eventCode: 'UP-3',
            name: 'Indie Film Gala',
            description: 'Cinema showcase',
            venue: 'Blue Note Club',
            category: 'Arts',
            eventDate: new Date(futureDate(25)),
            ticketPrice: 75,
            totalSeats: 150,
            availableSeats: 120,
          },
        ],
      });
    });

    it('returns only upcoming events with pagination', async () => {
      const res = await request(app).get('/api/events?page=1&limit=2');

      expect(res.status).toBe(200);
      expect(res.body.data.events).toHaveLength(2);
      expect(res.body.data.pagination).toMatchObject({
        page: 1,
        limit: 2,
        total: 3,
        totalPages: 2,
      });
      const codes = res.body.data.events.map((e: { eventCode: string }) => e.eventCode);
      expect(codes).not.toContain('PAST-1');
    });

    it('filters by category, venue, date range, price range, and combined filters', async () => {
      const byCategory = await request(app).get('/api/events/search?category=Technology');
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.data.events).toHaveLength(1);
      expect(byCategory.body.data.events[0].eventCode).toBe('UP-2');

      const byVenue = await request(app).get('/api/events/search?venue=Blue%20Note');
      expect(byVenue.body.data.events).toHaveLength(2);

      const byPrice = await request(app).get('/api/events/search?minPrice=50&maxPrice=100');
      expect(byPrice.body.data.events).toHaveLength(1);
      expect(byPrice.body.data.events[0].eventCode).toBe('UP-3');

      const byDate = await request(app).get(
        `/api/events/search?startDate=${futureDate(10)}&endDate=${futureDate(20)}`,
      );
      expect(byDate.body.data.events).toHaveLength(1);
      expect(byDate.body.data.events[0].eventCode).toBe('UP-2');

      const combined = await request(app).get(
        '/api/events/search?venue=Blue%20Note&category=Music&maxPrice=50',
      );
      expect(combined.body.data.events).toHaveLength(1);
      expect(combined.body.data.events[0].eventCode).toBe('UP-1');
    });
  });
});
