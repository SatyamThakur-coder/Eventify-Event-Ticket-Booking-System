import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller.js';
import { authenticate } from '../middleware/auth.js';

export const bookingRouter = Router();

bookingRouter.get('/me', authenticate, bookingController.myBookings);
bookingRouter.post('/:id/cancel', authenticate, bookingController.cancel);
