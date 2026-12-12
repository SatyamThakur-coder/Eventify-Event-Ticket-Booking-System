import type { Request, Response, NextFunction } from 'express';
import {
  addSeatsSchema,
  createEventSchema,
  paginationSchema,
  searchEventsSchema,
  updateEventSchema,
} from '../validators/event.validator.js';
import { eventService } from '../services/event.service.js';

export const eventController = {
  async listUpcoming(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { page, limit } = paginationSchema.parse(req.query);
      const data = await eventService.listUpcoming(page, limit);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const filters = searchEventsSchema.parse(req.query);
      const data = await eventService.searchEvents(filters);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await eventService.getById(String(req.params.id));
      res.status(200).json({ success: true, data: { event } });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = createEventSchema.parse(req.body);
      const event = await eventService.createEvent(input);
      res.status(201).json({ success: true, data: { event } });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = updateEventSchema.parse(req.body);
      const event = await eventService.updateEvent(String(req.params.id), input);
      res.status(200).json({ success: true, data: { event } });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await eventService.deleteEvent(String(req.params.id));
      res.status(200).json({ success: true, message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  },

  async addSeats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { seats } = addSeatsSchema.parse(req.body);
      const event = await eventService.addSeats(String(req.params.id), seats);
      res.status(200).json({ success: true, data: { event } });
    } catch (err) {
      next(err);
    }
  },

  async adminOverview(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await eventService.getAdminOverview();
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
};
