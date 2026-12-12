import dotenv from 'dotenv';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/password.js';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const prisma = new PrismaClient();

function daysFromNow(days: number, hour = 19): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d;
}

async function seed() {
  const adminEmail = process.env.ADMIN_SEED_EMAIL || 'admin@eventify.local';
  const adminPassword = process.env.ADMIN_SEED_PASSWORD || 'AdminEventify2026!';

  const adminPasswordHash = await hashPassword(adminPassword);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { name: 'Eventify Admin', role: 'ADMIN' },
    create: {
      name: 'Eventify Admin',
      email: adminEmail,
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  const sampleEvents = [
    {
      eventCode: 'EVT-TECH-2026',
      name: 'Global AI & Cloud Summit 2026',
      description:
        'Join 1,500+ engineers, architects, and founders for keynotes on distributed systems, LLM infrastructure, and production reliability.',
      venue: 'Moscone West Convention Center, San Francisco',
      category: 'Technology',
      eventDate: daysFromNow(14, 9),
      ticketPrice: 149.0,
      totalSeats: 250,
      availableSeats: 250,
      imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'EVT-MUS-2026',
      name: 'Midnight Neon Synthwave Live',
      description:
        'An immersive audio-visual electronic music experience featuring analog synthesizers, laser choreography, and guest DJs.',
      venue: 'Brooklyn Mirage, New York',
      category: 'Music',
      eventDate: daysFromNow(7, 21),
      ticketPrice: 65.0,
      totalSeats: 180,
      availableSeats: 180,
      imageUrl: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'EVT-ART-2026',
      name: 'Modern Architecture & Design Gala',
      description:
        'Evening exhibition, curated keynote panel, and gallery reception celebrating sustainable urban design and digital sculpture.',
      venue: 'Tate Modern Turbine Hall, London',
      category: 'Arts',
      eventDate: daysFromNow(21, 18),
      ticketPrice: 85.0,
      totalSeats: 120,
      availableSeats: 120,
      imageUrl: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'EVT-COM-2026',
      name: 'Late Night Stand-Up Showcase',
      description:
        'Five touring headliners deliver an unfiltered evening of sharp observational comedy and crowd-work.',
      venue: 'The Comedy Store, Los Angeles',
      category: 'Comedy',
      eventDate: daysFromNow(5, 20),
      ticketPrice: 42.5,
      totalSeats: 90,
      availableSeats: 90,
      imageUrl: 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'EVT-SPT-2026',
      name: 'Metro Night Marathon & Expo',
      description:
        'Illuminated 10K & half-marathon run through downtown landmarks with live pacers, finisher medals, and recovery lounge.',
      venue: 'Grant Park Pavilion, Chicago',
      category: 'Sports',
      eventDate: daysFromNow(28, 19),
      ticketPrice: 55.0,
      totalSeats: 400,
      availableSeats: 400,
      imageUrl: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'EVT-WRK-2026',
      name: 'Full-Stack TDD & Distributed Systems Workshop',
      description:
        'Hands-on engineering bootcamp covering PostgreSQL concurrency, row locking, and end-to-end TypeScript testing.',
      venue: 'Austin Tech Hub, Austin',
      category: 'Workshop',
      eventDate: daysFromNow(10, 10),
      ticketPrice: 95.0,
      totalSeats: 60,
      availableSeats: 60,
      imageUrl: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'EVT-BIZ-2026',
      name: 'Founders & Product Leaders Forum',
      description:
        'Fireside chats and tactical roundtables with SaaS founders, VPs of Product, and seed investors.',
      venue: 'Marina Bay Convention Centre, Singapore',
      category: 'Business',
      eventDate: daysFromNow(35, 9),
      ticketPrice: 175.0,
      totalSeats: 150,
      availableSeats: 150,
      imageUrl: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'EVT-VIP-2026',
      name: 'Acoustic Rooftop Sessions',
      description:
        'Intimate sunset acoustic performance overlooking the skyline with limited VIP seating.',
      venue: 'Skyline Terrace, Seattle',
      category: 'Music',
      eventDate: daysFromNow(3, 19),
      ticketPrice: 79.0,
      totalSeats: 25,
      availableSeats: 5,
      imageUrl: 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80',
    },
  ];

  for (const ev of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: ev.eventCode },
      update: {},
      create: ev,
    });
  }

  console.log(`Seeded admin account (${adminEmail}) and ${sampleEvents.length} sample events.`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
