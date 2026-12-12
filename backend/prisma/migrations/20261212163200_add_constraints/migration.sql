-- Enforce seat invariants and positive ticket constraints at the database layer
ALTER TABLE "Event"
  ADD CONSTRAINT "Event_totalSeats_nonneg" CHECK ("totalSeats" >= 0),
  ADD CONSTRAINT "Event_availableSeats_nonneg" CHECK ("availableSeats" >= 0),
  ADD CONSTRAINT "Event_availableSeats_lte_totalSeats" CHECK ("availableSeats" <= "totalSeats"),
  ADD CONSTRAINT "Event_ticketPrice_nonneg" CHECK ("ticketPrice" >= 0);

ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_tickets_positive" CHECK ("tickets" >= 1),
  ADD CONSTRAINT "Booking_totalPrice_nonneg" CHECK ("totalPrice" >= 0);
