import type { Response, NextFunction } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { bookTicketsSchema } from '../validators/booking.validator.js';
import { bookingService } from '../services/booking.service.js';
import { AppError } from '../utils/errors.js';

export const bookingController = {
  async book(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
      }
      const { tickets } = bookTicketsSchema.parse(req.body);
      const booking = await bookingService.bookTickets(
        req.user.userId,
        String(req.params.id),
        tickets,
      );
      res.status(201).json({ success: true, data: { booking } });
    } catch (err) {
      next(err);
    }
  },

  async myBookings(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
      }
      const bookings = await bookingService.getUserBookings(req.user.userId);
      res.status(200).json({ success: true, data: { bookings } });
    } catch (err) {
      next(err);
    }
  },

  async cancel(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
      }
      const booking = await bookingService.cancelBooking(
        req.user.userId,
        String(req.params.id),
      );
      res.status(200).json({ success: true, data: { booking } });
    } catch (err) {
      next(err);
    }
  },
};
