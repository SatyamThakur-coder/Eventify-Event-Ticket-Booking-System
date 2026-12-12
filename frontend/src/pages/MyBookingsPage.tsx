import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, XCircle, ArrowRight } from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { BookingItem } from '../types';
import { cancelBooking, fetchMyBookings } from '../services/bookingService';
import { useToast } from '../context/ToastContext';
import { extractApiErrorMessage, formatCurrency, formatEventDate } from '../utils/format';

export function MyBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [targetBooking, setTargetBooking] = useState<BookingItem | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = () => {
    setLoading(true);
    setError(null);
    fetchMyBookings()
      .then((data) => setBookings(data))
      .catch((err) => setError(extractApiErrorMessage(err, 'Failed to load bookings')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleConfirmCancel = async () => {
    if (!targetBooking) return;
    setCancelling(true);
    try {
      const updated = await cancelBooking(targetBooking.id);
      setBookings((prev) =>
        prev.map((b) => (b.id === updated.id ? { ...b, ...updated } : b)),
      );
      showToast('success', 'Booking cancelled and seats restored.');
      setTargetBooking(null);
    } catch (err) {
      showToast('error', extractApiErrorMessage(err, 'Unable to cancel booking'));
      setTargetBooking(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <MainLayout>
      <div className="bg-navy-900 text-white py-10 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight">My Bookings</h1>
          <p className="text-slate-300 mt-1 text-sm">
            Review your ticket reservations, locked pricing, and upcoming event passes.
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-36 rounded-2xl bg-slate-200 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-700 text-sm">
            {error}
          </div>
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-14 text-center shadow-sm">
            <Ticket className="w-10 h-10 text-indigo-400 mx-auto mb-3" />
            <h2 className="text-xl font-bold text-navy-900">No bookings yet</h2>
            <p className="text-sm text-slate-500 mt-1">
              Discover upcoming concerts, tech summits, and workshops to reserve your first ticket.
            </p>
            <Link
              to="/events"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-brand-accent px-6 py-2.5 text-sm font-semibold text-white"
            >
              Browse Events <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => {
              const eventDate = booking.event ? new Date(booking.event.eventDate) : null;
              const isUpcoming = eventDate ? eventDate.getTime() > Date.now() : false;
              const canCancel = booking.status === 'CONFIRMED' && isUpcoming;

              return (
                <div
                  key={booking.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                          booking.status === 'CONFIRMED'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {booking.status}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        ID: {booking.id.slice(0, 8)}...
                      </span>
                      <span className="text-xs text-slate-500">
                        Booked {formatEventDate(booking.bookedAt)}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-navy-900">
                      {booking.event?.name || 'Event'}
                    </h2>

                    {booking.event && (
                      <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-brand-500" />
                          {formatEventDate(booking.event.eventDate)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-brand-500" />
                          {booking.event.venue}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-3 border-t md:border-t-0 pt-4 md:pt-0 border-slate-100">
                    <div className="text-left md:text-right">
                      <p className="text-xs text-slate-500">
                        {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                      </p>
                      <p className="text-xl font-extrabold text-navy-900">
                        {formatCurrency(booking.totalPrice)}
                      </p>
                    </div>

                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => setTargetBooking(booking)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                      >
                        <XCircle className="w-4 h-4" />
                        Cancel Booking
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(targetBooking)}
        title="Confirm Cancellation"
        description={
          targetBooking ? (
            <p>
              Are you sure you want to cancel your <strong>{targetBooking.tickets}</strong> ticket(s)
              for <strong>{targetBooking.event?.name}</strong>? Seats will be released immediately.
            </p>
          ) : null
        }
        confirmLabel="Yes, Cancel Booking"
        confirmVariant="danger"
        isSubmitting={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setTargetBooking(null)}
      />
    </MainLayout>
  );
}
