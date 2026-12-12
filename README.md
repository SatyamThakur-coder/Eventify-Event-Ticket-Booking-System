# Eventify – Event Ticket Booking System

## 1. Project Title
**Eventify** – Full-Stack Event Ticket Booking & Inventory Management Platform

## 2. Project Overview
Eventify is a production-quality full-stack event discovery and ticket booking web application built with TypeScript, React, Express.js, Prisma ORM, and PostgreSQL. Customers can register, sign in, browse and multi-filter upcoming events, book tickets with real-time transactional seat locking, inspect booking history, and cancel eligible reservations. Administrators manage event inventory, capacity, and seat additions through a role-protected Admin Dashboard.

## 3. Problem Statement
Event ticketing platforms fail when concurrent ticket purchases race against shared seat counts (causing overselling), when price updates retroactively alter historical receipts, or when deleting an event silently destroys audit and booking records. Eventify solves these problems with PostgreSQL row-level locking (`FOR UPDATE`), atomic seat decrements, database `CHECK` constraints, immutable booking `totalPrice` snapshots, and strict foreign-key deletion guards.

## 4. Key Features
- **Authentication & RBAC:** Secure user registration and login using `bcryptjs` password hashing, signed JWT tokens, rate-limited auth routes, mass-assignment protection, and `USER` / `ADMIN` role enforcement.
- **Upcoming Event Discovery & Multi-Filter Search:** Paginated upcoming events (`eventDate > now`) with debounced search by name, venue, category, date range, and min/max ticket price.
- **Transactional Ticket Booking & Concurrency Safety:** Row-locked PostgreSQL transactions ensure concurrent booking requests never oversell seats and failed bookings never alter availability.
- **Booking History & Safe Cancellations:** Users view only their own bookings, preserve original locked `totalPrice`, and can cancel upcoming `CONFIRMED` bookings to restore seats atomically (preventing double cancellations or post-start cancellations).
- **Admin Dashboard:** KPI overview (`Total Events`, `Total Bookings`, `Total Tickets Booked`), create/edit event modals, safe event deletion (`409` if booking history exists), and transactional seat additions.

## 5. Technology Stack
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router v6, Axios, React Hook Form, Zod, Lucide React
- **Backend:** Node.js, TypeScript, Express.js, Prisma ORM, JWT (`jsonwebtoken`), `bcryptjs`, Zod, Helmet, CORS, `express-rate-limit`
- **Database:** PostgreSQL 16 (via Docker Compose)
- **Testing & Tooling:** Vitest, Supertest, React Testing Library, `@vitest/coverage-v8`, ESLint, Prettier

## 6. System Architecture
Eventify follows a layered monorepo architecture separating HTTP routing, validation, business logic, and data access (see [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)):

```
eventify/
├── frontend/          # React + Vite SPA (components, pages, layouts, hooks, context, services, validation)
├── backend/           # Express REST API (routes, middleware, validators, controllers, services, repositories, prisma)
├── docs/              # Architecture documentation
├── prompts/           # Exported AI session logs for transparency
├── screenshots/       # Verified UI screenshots
├── docker-compose.yml # Local dev & test PostgreSQL 16 services
└── package.json       # Root monorepo helper scripts
```

## 7. Database Schema
Defined in [`backend/prisma/schema.prisma`](./backend/prisma/schema.prisma) with PostgreSQL `CHECK` constraints in [`backend/prisma/migrations/`](./backend/prisma/migrations/):

- **`User`**: `id` (UUID PK), `name`, `email` (unique), `passwordHash`, `role` (`USER` | `ADMIN`), `createdAt`, `updatedAt`
- **`Event`**: `id` (UUID PK), `eventCode` (unique), `name`, `description`, `venue`, `category`, `eventDate`, `ticketPrice` (`DECIMAL(10,2)`), `totalSeats`, `availableSeats`, `imageUrl`, `createdAt`, `updatedAt` (indexed on `eventDate`, `category`, `venue`, `ticketPrice`)
- **`Booking`**: `id` (UUID PK), `userId` (FK -> `User`), `eventId` (FK -> `Event`), `tickets`, `totalPrice` (`DECIMAL(10,2)`), `status` (`CONFIRMED` | `CANCELLED`), `bookedAt`, `cancelledAt` (indexed on `userId`, `eventId`, `status`; `ON DELETE RESTRICT` preserves booking history)

## 8. API Endpoint Documentation

### Health
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API health status |

### Authentication
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a `USER` account and return JWT + safe user |
| `POST` | `/api/auth/login` | Public | Verify credentials and return JWT + safe user |
| `GET` | `/api/auth/me` | Bearer JWT | Return current authenticated user profile |

### Events
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Public | Paginated upcoming events (`page`, `limit`) |
| `GET` | `/api/events/search` | Public | Filter by `q`, `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`, `page`, `limit` |
| `GET` | `/api/events/:id` | Public | Get single event details |
| `POST` | `/api/events` | Admin | Create event (rejects duplicate `eventCode` with `409`) |
| `PUT` | `/api/events/:id` | Admin | Update event and maintain seat capacity consistency |
| `DELETE` | `/api/events/:id` | Admin | Delete event (rejects with `409` if bookings exist) |
| `POST` | `/api/events/:id/add-seats` | Admin | Transactionally increase `totalSeats` and `availableSeats` |
| `GET` | `/api/events/admin/overview` | Admin | Admin KPIs and full event inventory |

### Bookings
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/events/:id/book` | Bearer JWT | Transactionally book `{ tickets }` seats at current price |
| `GET` | `/api/bookings/me` | Bearer JWT | List authenticated user's bookings with event details |
| `POST` | `/api/bookings/:id/cancel` | Bearer JWT | Cancel owner's upcoming `CONFIRMED` booking & restore seats |

All error responses return a uniform payload:
```json
{
  "success": false,
  "message": "Insufficient seats available",
  "error": "INSUFFICIENT_SEATS"
}
```

## 9. Installation Requirements
- **Node.js** >= 20 (tested on Node v25.7.0)
- **npm** >= 10
- **Docker & Docker Compose** (for local PostgreSQL development and test databases)

Install dependencies:
```bash
npm --prefix backend install
npm --prefix frontend install
```

## 10. PostgreSQL Configuration
Start both development (`localhost:5434`) and isolated test (`localhost:5433`) PostgreSQL 16 containers:
```bash
docker compose up -d
```

## 11. Environment Variable Configuration
Copy the example environment files and customize secrets as needed:
- Root (optional Docker overrides): `.env.example`
- Backend: copy `backend/.env.example` to `backend/.env` and `backend/.env.test`
- Frontend: copy `frontend/.env.example` to `frontend/.env`

Backend variables (`backend/.env.example`):
```env
DATABASE_URL=postgresql://eventify:eventify_dev_password@localhost:5434/eventify?schema=public
TEST_DATABASE_URL=postgresql://eventify:eventify_test_password@localhost:5433/eventify_test?schema=public
JWT_SECRET=change_this_to_a_long_random_secret_at_least_32_chars
JWT_EXPIRES_IN=7d
PORT=5000
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
ADMIN_SEED_EMAIL=admin@eventify.local
ADMIN_SEED_PASSWORD=ChangeMeAdmin123!
```

## 12. Database Migration Instructions
Generate Prisma Client and run migrations:
```bash
npm --prefix backend run prisma:generate
npm --prefix backend run prisma:migrate:deploy
```

To apply migrations to the test database (`localhost:5433`):
```bash
DATABASE_URL="postgresql://eventify:eventify_test_password@localhost:5433/eventify_test?schema=public" npx --prefix backend prisma migrate deploy --schema=backend/prisma/schema.prisma
```

## 13. Database Seeding Instructions
Run the idempotent seed script to create the development admin account and 8 upcoming sample events:
```bash
npm --prefix backend run prisma:seed
```

## 14. Backend Startup Instructions
Development mode:
```bash
npm --prefix backend run dev
```
Production build & start:
```bash
npm --prefix backend run build
npm --prefix backend run start
```
The API listens on `http://localhost:5000`.

## 15. Frontend Startup Instructions
Development server:
```bash
npm --prefix frontend run dev
```
Production build:
```bash
npm --prefix frontend run build
```
The web UI runs on `http://localhost:5173`.

## 16. Test Execution Instructions
Run all backend unit & integration tests (against PostgreSQL test DB):
```bash
npm --prefix backend test
```
Run backend unit tests only:
```bash
npm --prefix backend run test:unit
```
Run backend integration tests only:
```bash
npm --prefix backend run test:integration
```
Run backend coverage report:
```bash
npm --prefix backend run test:coverage
```
Run frontend component & integration tests:
```bash
npm --prefix frontend test
```

## 17. Test Coverage Report
Measured via `npm --prefix backend run test:coverage` (`@vitest/coverage-v8`, 6 test files, 37/37 tests passing):
- **Overall Backend (`src/`):** `87.79%` statements / lines, `91.22%` functions, `77.24%` branches
- **`src/services/`:** `89.83%` (`auth.service.ts`: `95.00%`, `booking.service.ts`: `95.34%`, `event.service.ts`: `84.16%`)
- **`src/validators/`:** `100.00%`
- **`src/routes/`:** `100.00%`
- **`src/utils/`:** `91.30%`
- **Frontend Suite:** 3 test files, 7/7 tests passing (auth validation, event search, booking calculation & confirmation, booking history & cancellation, admin route guard & KPI dashboard)

## 18. Screenshots
Actual screenshots captured from the running full-stack application are stored in [`screenshots/`](./screenshots/):
- **Landing Page:** [`01-landing-page.png`](./screenshots/01-landing-page.png)
- **Events Dashboard:** [`02-events-dashboard.png`](./screenshots/02-events-dashboard.png)
- **Event Details & Booking:** [`03-event-details.png`](./screenshots/03-event-details.png)
- **My Bookings:** [`04-my-bookings.png`](./screenshots/04-my-bookings.png)
- **Login Page:** [`05-login-page.png`](./screenshots/05-login-page.png)
- **Admin Dashboard:** [`06-admin-dashboard.png`](./screenshots/06-admin-dashboard.png)

## 19. Admin Demo Account Instructions
After running `npm --prefix backend run prisma:seed` (using `backend/.env` values):
1. Navigate to `http://localhost:5173/login`.
2. Sign in with the seeded development admin email configured in `ADMIN_SEED_EMAIL` (default `admin@eventify.local`) and `ADMIN_SEED_PASSWORD` from your local `backend/.env`.
3. You will be redirected to `/admin` to create/edit/delete events and add seats.

## 20. My AI Usage
- **Tools Used:** Google Antigravity (running inside Antigravity IDE).
- **What Google Antigravity Assisted With:** Scaffolding the monorepo structure, writing Prisma schema & SQL `CHECK` constraint migrations, implementing Red-Green-Refactor TDD cycles for backend auth/events/booking APIs, building the React + Tailwind frontend components and Admin Dashboard, and authoring automated tests and verification scripts.
- **Test Generation & Debugging Assistance:** Generated unit tests (`auth.utils.test.ts`, `event.validator.test.ts`, `booking.validator.test.ts`), PostgreSQL integration tests (`auth.test.ts`, `events.test.ts`, `bookings.test.ts` including concurrent booking race-condition verification), and React Testing Library tests. Diagnosed and resolved Node.js v25 `localStorage` test-environment conflicts and strict TypeScript `ImportMeta.env` typing.
- **Architectural Decisions:** Designed PostgreSQL row-level locking (`SELECT ... FOR UPDATE`) combined with atomic conditional `UPDATE` statements (`availableSeats >= tickets`) inside `prisma.$transaction`, `ON DELETE RESTRICT` to prevent destroying booking history, and explicit DTO field selection to block mass assignment.
- **Code Review & Refactoring:** Enforced ESLint (`0` errors/warnings), TypeScript strict checks (`tsc --noEmit`), and consistent error payloads (`{ success: false, message, error }`).
- **What Was Manually/Directly Verified:** Executed all backend unit/integration tests against live PostgreSQL 16, verified >= 80% coverage, ran frontend Vitest and production Vite builds, and ran live Playwright E2E checks against running Express + Vite + PostgreSQL servers (including live concurrent booking bursts and visual inspection of captured PNG screenshots).
- **Personal Reflection on AI-Assisted Development:** Pairing strict Red-Green-Refactor TDD with AI assistance accelerated boilerplate and edge-case test authoring while keeping every business rule verified against real PostgreSQL transactions rather than mocks.
- **Session Log:** Stored in [`prompts/antigravity-session.jsonl`](./prompts/antigravity-session.jsonl).

## 21. Git Development History
Developed incrementally using TDD commits (`chore:` -> `test:` RED -> `feat:` GREEN) with truthful AI co-author trailers:
- `chore: initialize project structure`
- `chore: configure postgresql migrations and database constraints`
- `test: add authentication unit and integration tests`
- `feat: implement user registration and JWT authentication`
- `test: add event management and search tests`
- `feat: implement event management and search APIs`
- `test: add ticket booking, cancellation, and concurrency tests`
- `feat: implement transactional ticket booking and cancellation`
- `chore: add idempotent database seed script`
- `test: add frontend integration tests`
- `feat: build React frontend and admin dashboard`
- `docs: add README, screenshots, and AI session transparency logs`

## 22. Future Improvements
- Payment gateway integration (e.g., Stripe Checkout webhooks) with idempotency keys.
- QR code ticket generation and PDF pass downloads on the My Bookings page.
- Email notifications for booking confirmations and cancellations.
- Refresh token rotation and account password reset flow.
