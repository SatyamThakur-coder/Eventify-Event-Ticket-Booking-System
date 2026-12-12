# Eventify Architecture Specification

## Overview
Eventify is a full-stack Event Ticket Booking System structured as a TypeScript monorepo with a RESTful Express + Prisma + PostgreSQL backend and a React + Vite + Tailwind CSS frontend.

## Monorepo Layout
- `backend/`: Express API, layered into `routes/`, `middleware/`, `validators/`, `controllers/`, `services/`, `repositories/`, `config/`, `utils/`, `types/`, `prisma/`, and `tests/`.
- `frontend/`: React SPA layered into `pages/`, `components/`, `layouts/`, `hooks/`, `context/`, `services/`, `validation/`, `types/`, `utils/`.
- `docs/`: Architecture and technical specifications.
- `prompts/`: Complete AI conversation logs for transparency.
- `screenshots/`: Application screenshots captured after verification.

## Database & Concurrency Design
- **User**: `id`, `name`, `email` (unique), `passwordHash`, `role` (`USER` | `ADMIN`), timestamps.
- **Event**: `id`, `eventCode` (unique), `name`, `description`, `venue`, `category`, `eventDate`, `ticketPrice` (`DECIMAL(10,2)`), `totalSeats`, `availableSeats`, `imageUrl`, timestamps.
- **Booking**: `id`, `userId`, `eventId`, `tickets`, `totalPrice` (`DECIMAL(10,2)`), `status` (`CONFIRMED` | `CANCELLED`), `bookedAt`, `cancelledAt`.

### Concurrency & Consistency Strategy
1. **Booking (`POST /api/events/:id/book`)**:
   Runs inside a PostgreSQL transaction (`prisma.$transaction`). Executes an atomic conditional update on `Event` (`UPDATE "Event" SET "availableSeats" = "availableSeats" - $tickets WHERE "id" = $id AND "availableSeats" >= $tickets AND "eventDate" > NOW()`) or row lock (`SELECT ... FOR UPDATE`) to guarantee zero overselling under concurrent requests. Computes `totalPrice = ticketPrice * tickets` at booking time and creates a `CONFIRMED` booking.
2. **Cancellation (`POST /api/bookings/:id/cancel`)**:
   Runs inside a PostgreSQL transaction. Locks/verifies the booking belongs to `req.user.id`, is currently `CONFIRMED`, and the event has not started. Marks status `CANCELLED`, sets `cancelledAt`, and atomically increments `availableSeats` bounded by `totalSeats`.
3. **Seat Addition (`POST /api/events/:id/add-seats`)**:
   Runs inside a transaction incrementing both `totalSeats` and `availableSeats` by the validated positive integer.
4. **Safe Event Deletion (`DELETE /api/events/:id`)**:
   Rejects deletion with `409 Conflict` if any booking history exists for the event (`onDelete: Restrict`), preventing silent destruction of booking records.
