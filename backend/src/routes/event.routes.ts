import { Router } from 'express';
import { eventController } from '../controllers/event.controller.js';
import { bookingController } from '../controllers/booking.controller.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

export const eventRouter = Router();

eventRouter.get('/', eventController.listUpcoming);
eventRouter.get('/search', eventController.search);
eventRouter.get('/admin/overview', authenticate, requireAdmin, eventController.adminOverview);
eventRouter.get('/:id', eventController.getById);

eventRouter.post('/', authenticate, requireAdmin, eventController.create);
eventRouter.put('/:id', authenticate, requireAdmin, eventController.update);
eventRouter.delete('/:id', authenticate, requireAdmin, eventController.remove);
eventRouter.post('/:id/book', authenticate, bookingController.book);
eventRouter.post('/:id/add-seats', authenticate, requireAdmin, eventController.addSeats);
