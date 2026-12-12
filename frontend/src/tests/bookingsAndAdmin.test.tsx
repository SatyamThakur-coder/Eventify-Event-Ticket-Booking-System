import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { AdminRoute } from '../components/ProtectedRoute';
import * as bookingService from '../services/bookingService';
import * as eventService from '../services/eventService';

vi.mock('../services/bookingService');
vi.mock('../services/eventService');

describe('Booking History, Cancellation & Admin Guard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays user booking history and cancels an eligible booking via confirmation dialog', async () => {
    const user = userEvent.setup();
    localStorage.setItem('eventify_token', 'user-jwt');
    localStorage.setItem(
      'eventify_user',
      JSON.stringify({ id: 'u1', name: 'Alice', email: 'a@b.com', role: 'USER' }),
    );

    vi.mocked(bookingService.fetchMyBookings).mockResolvedValue([
      {
        id: 'bk-99',
        userId: 'u1',
        eventId: 'evt-1',
        tickets: 2,
        totalPrice: 100,
        status: 'CONFIRMED',
        bookedAt: new Date().toISOString(),
        cancelledAt: null,
        event: {
          id: 'evt-1',
          eventCode: 'MUS-101',
          name: 'Neon Synth Live',
          description: 'Show',
          venue: 'Brooklyn Mirage',
          category: 'Music',
          eventDate: new Date(Date.now() + 86400000 * 5).toISOString(),
          ticketPrice: 50,
          totalSeats: 100,
          availableSeats: 98,
          imageUrl: null,
        },
      },
    ]);

    vi.mocked(bookingService.cancelBooking).mockResolvedValue({
      id: 'bk-99',
      userId: 'u1',
      eventId: 'evt-1',
      tickets: 2,
      totalPrice: 100,
      status: 'CANCELLED',
      bookedAt: new Date().toISOString(),
      cancelledAt: new Date().toISOString(),
    });

    render(
      <MemoryRouter initialEntries={['/bookings']}>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/bookings" element={<MyBookingsPage />} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Neon Synth Live')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /cancel booking/i }));
    expect(await screen.findByText(/confirm cancellation/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /yes, cancel booking/i }));

    await waitFor(() => {
      expect(bookingService.cancelBooking).toHaveBeenCalledWith('bk-99');
    });
  });

  it('blocks non-admin users from accessing the Admin Dashboard', async () => {
    localStorage.setItem('eventify_token', 'user-jwt');
    localStorage.setItem(
      'eventify_user',
      JSON.stringify({ id: 'u1', name: 'Alice', email: 'a@b.com', role: 'USER' }),
    );

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/events" element={<div>Redirected to Events</div>} />
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminDashboardPage />
                  </AdminRoute>
                }
              />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Redirected to Events')).toBeInTheDocument();
    expect(eventService.fetchAdminOverview).not.toHaveBeenCalled();
  });

  it('renders admin KPIs and event table for ADMIN users', async () => {
    localStorage.setItem('eventify_token', 'admin-jwt');
    localStorage.setItem(
      'eventify_user',
      JSON.stringify({ id: 'a1', name: 'Admin', email: 'admin@b.com', role: 'ADMIN' }),
    );

    vi.mocked(eventService.fetchAdminOverview).mockResolvedValue({
      stats: { totalEvents: 4, totalBookings: 12, totalTicketsBooked: 28 },
      events: [
        {
          id: 'evt-1',
          eventCode: 'ADM-01',
          name: 'Admin Managed Summit',
          description: 'Desc',
          venue: 'Main Hall',
          category: 'Technology',
          eventDate: new Date(Date.now() + 86400000 * 3).toISOString(),
          ticketPrice: 99,
          totalSeats: 200,
          availableSeats: 172,
          imageUrl: null,
        },
      ],
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminDashboardPage />
                  </AdminRoute>
                }
              />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Admin Managed Summit')).toBeInTheDocument();
    expect(screen.getByText('28')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create event/i })).toBeInTheDocument();
  });
});
