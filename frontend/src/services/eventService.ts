import { api } from './api';
import type { AdminOverview, EventItem, PaginatedEventsResponse } from '../types';
import type { EventFormValues } from '../validation/schemas';

export interface SearchEventParams {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  page?: number;
  limit?: number;
}

export async function fetchUpcomingEvents(
  page = 1,
  limit = 9,
): Promise<PaginatedEventsResponse> {
  const res = await api.get<{ success: boolean; data: PaginatedEventsResponse }>('/events', {
    params: { page, limit },
  });
  return res.data.data;
}

export async function searchEvents(params: SearchEventParams): Promise<PaginatedEventsResponse> {
  const cleanParams: Record<string, string | number> = {};
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== '' && val !== 'All') {
      cleanParams[key] = val;
    }
  });
  const res = await api.get<{ success: boolean; data: PaginatedEventsResponse }>('/events/search', {
    params: cleanParams,
  });
  return res.data.data;
}

export async function fetchEventById(id: string): Promise<EventItem> {
  const res = await api.get<{ success: boolean; data: { event: EventItem } }>(`/events/${id}`);
  return res.data.data.event;
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  const res = await api.get<{ success: boolean; data: AdminOverview }>('/events/admin/overview');
  return res.data.data;
}

export async function createEvent(payload: EventFormValues): Promise<EventItem> {
  const res = await api.post<{ success: boolean; data: { event: EventItem } }>('/events', {
    ...payload,
    eventDate: new Date(payload.eventDate).toISOString(),
  });
  return res.data.data.event;
}

export async function updateEvent(
  id: string,
  payload: Partial<EventFormValues>,
): Promise<EventItem> {
  const res = await api.put<{ success: boolean; data: { event: EventItem } }>(`/events/${id}`, {
    ...payload,
    ...(payload.eventDate ? { eventDate: new Date(payload.eventDate).toISOString() } : {}),
  });
  return res.data.data.event;
}

export async function deleteEvent(id: string): Promise<void> {
  await api.delete(`/events/${id}`);
}

export async function addEventSeats(id: string, seats: number): Promise<EventItem> {
  const res = await api.post<{ success: boolean; data: { event: EventItem } }>(
    `/events/${id}/add-seats`,
    { seats },
  );
  return res.data.data.event;
}
