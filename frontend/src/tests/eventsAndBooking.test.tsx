import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { EventsPage } from '../pages/EventsPage';
import { EventDetailsPage } from '../pages/EventDetailsPage';
import * as eventService from '../services/eventService';
import * as bookingService from '../services/bookingService';

vi.mock('../services/eventService');
vi.mock('../services/bookingService');

const mockEvents = [
  {
    id: 'evt-1',
    eventCode: 'MUS-101',
    name: 'Neon Synth Live',
    description: 'Electronic music night',
    venue: 'Brooklyn Mirage',
    category: 'Music',
    eventDate: new Date(Date.now() + 86400000 * 5).toISOString(),
    ticketPrice: 50,
    totalSeats: 100,
    availableSeats: 12,
    imageUrl: null,
  },
  {
    id: 'evt-2',
    eventCode: 'TEC-202',
    name: 'Sold Out Tech Conf',
    description: 'Engineering talks',
    venue: 'Moscone West',
    category: 'Technology',
    eventDate: new Date(Date.now() + 86400000 * 10).toISOString(),
    ticketPrice: 120,
    totalSeats: 100,
    availableSeats: 0,
    imageUrl: null,
  },
];

describe('Events Dashboard, Search & Booking Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists events, displays Sold Out indicator, and searches via API', async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.fetchUpcomingEvents).mockResolvedValue({
      events: mockEvents,
      pagination: { page: 1, limit: 9, total: 2, totalPages: 1 },
    });
    vi.mocked(eventService.searchEvents).mockResolvedValue({
      events: [mockEvents[0]],
      pagination: { page: 1, limit: 9, total: 1, totalPages: 1 },
    });

    render(
      <MemoryRouter initialEntries={['/events']}>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/events" element={<EventsPage />} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Neon Synth Live')).toBeInTheDocument();
    expect(screen.getByText('Sold Out Tech Conf')).toBeInTheDocument();
    expect(screen.getByText('Sold Out')).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/search events/i);
    await user.type(searchInput, 'Neon');

    await waitFor(() => {
      expect(eventService.searchEvents).toHaveBeenCalled();
    });
  });

  it('calculates total price and confirms booking on Event Details page', async () => {
    const user = userEvent.setup();
    localStorage.setItem('eventify_token', 'fake-jwt');
    localStorage.setItem(
      'eventify_user',
      JSON.stringify({ id: 'u1', name: 'Alice', email: 'a@b.com', role: 'USER' }),
    );

    vi.mocked(eventService.fetchEventById).mockResolvedValue(mockEvents[0]);
    vi.mocked(bookingService.bookEventTickets).mockResolvedValue({
      id: 'bk-1',
      userId: 'u1',
      eventId: 'evt-1',
      tickets: 2,
      totalPrice: 100,
      status: 'CONFIRMED',
      bookedAt: new Date().toISOString(),
      cancelledAt: null,
    });

    render(
      <MemoryRouter initialEntries={['/events/evt-1']}>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/events/:id" element={<EventDetailsPage />} />
              <Route path="/bookings" element={<div>My Bookings Redirect</div>} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Neon Synth Live')).toBeInTheDocument();

    const incrementBtn = screen.getByRole('button', { name: /increase tickets/i });
    await user.click(incrementBtn);

    expect(screen.getAllByText('$100.00').length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: /book tickets/i }));
    expect(await screen.findByText(/confirm your booking/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(bookingService.bookEventTickets).toHaveBeenCalledWith('evt-1', 2);
    });
  });
});
