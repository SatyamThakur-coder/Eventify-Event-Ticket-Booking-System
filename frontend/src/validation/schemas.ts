import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    email: z.string().trim().email('Please enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must be at most 128 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const eventFormSchema = z.object({
  eventCode: z.string().trim().min(2, 'Event code is required').max(40),
  name: z.string().trim().min(3, 'Event name must be at least 3 characters').max(150),
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(2000),
  venue: z.string().trim().min(2, 'Venue is required').max(150),
  category: z.string().trim().min(2, 'Category is required').max(60),
  eventDate: z.string().min(1, 'Event date and time is required'),
  ticketPrice: z.coerce.number().min(0, 'Ticket price cannot be negative'),
  totalSeats: z.coerce.number().int('Total seats must be a whole number').min(1, 'Minimum 1 seat'),
  imageUrl: z.string().trim().url('Must be a valid URL').optional().or(z.literal('')),
});

export const addSeatsSchema = z.object({
  seats: z.coerce.number().int('Seats must be a whole number').min(1, 'Must add at least 1 seat'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type EventFormValues = z.infer<typeof eventFormSchema>;
export type AddSeatsFormValues = z.infer<typeof addSeatsSchema>;
