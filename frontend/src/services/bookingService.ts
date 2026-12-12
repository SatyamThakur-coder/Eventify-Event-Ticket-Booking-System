import { api } from './api';
import type { BookingItem } from '../types';

export async function bookEventTickets(eventId: string, tickets: number): Promise<BookingItem> {
  const res = await api.post<{ success: boolean; data: { booking: BookingItem } }>(
    `/events/${eventId}/book`,
    { tickets },
  );
  return res.data.data.booking;
}

export async function fetchMyBookings(): Promise<BookingItem[]> {
  const res = await api.get<{ success: boolean; data: { bookings: BookingItem[] } }>('/bookings/me');
  return res.data.data.bookings;
}

export async function cancelBooking(bookingId: string): Promise<BookingItem> {
  const res = await api.post<{ success: boolean; data: { booking: BookingItem } }>(
    `/bookings/${bookingId}/cancel`,
  );
  return res.data.data.booking;
}
