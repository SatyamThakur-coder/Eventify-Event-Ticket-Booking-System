import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Minus,
  Plus,
  Ticket,
  Users,
  CheckCircle2,
} from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { EventItem } from '../types';
import { fetchEventById } from '../services/eventService';
import { bookEventTickets } from '../services/bookingService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  FALLBACK_EVENT_IMAGE,
  extractApiErrorMessage,
  formatCurrency,
  formatEventDate,
} from '../utils/format';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tickets, setTickets] = useState(1);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    fetchEventById(id)
      .then((data) => {
        if (active) setEvent(data);
      })
      .catch((err) => {
        if (active) setError(extractApiErrorMessage(err, 'Event not found'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleConfirmBooking = async () => {
    if (!event) return;
    setBookingSubmitting(true);
    try {
      await bookEventTickets(event.id, tickets);
      showToast('success', `Booked ${tickets} ticket(s) for ${event.name}!`);
      setConfirmOpen(false);
      navigate('/bookings');
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Failed to complete booking');
      showToast('error', msg);
      setConfirmOpen(false);
    } finally {
      setBookingSubmitting(false);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="max-w-5xl mx-auto px-4 py-12">
          <div className="h-96 rounded-2xl bg-slate-200 animate-pulse" />
        </div>
      </MainLayout>
    );
  }

  if (error || !event) {
    return (
      <MainLayout>
        <div className="max-w-3xl mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-navy-900">Event unavailable</h1>
          <p className="text-slate-600 mt-2">{error || 'This event could not be found.'}</p>
          <Link
            to="/events"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Events
          </Link>
        </div>
      </MainLayout>
    );
  }

  const isSoldOut = event.availableSeats <= 0;
  const totalPrice = event.ticketPrice * tickets;

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          to="/events"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-navy-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Events
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Event Banner & Description */}
          <div className="lg:col-span-2 space-y-6">
            <div className="relative h-72 sm:h-96 rounded-2xl overflow-hidden bg-navy-900 shadow-lg">
              <img
                src={event.imageUrl || FALLBACK_EVENT_IMAGE}
                alt={event.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-navy-950/20 to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 text-white">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold">
                    {event.category}
                  </span>
                  <span className="rounded-full bg-white/15 backdrop-blur-sm px-3 py-1 text-xs font-mono">
                    {event.eventCode}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-4xl font-extrabold">{event.name}</h1>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-5">
              <h2 className="text-xl font-bold text-navy-900">About This Event</h2>
              <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                {event.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                <div className="flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-brand-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-400">Date & Time</p>
                    <p className="text-sm font-medium text-navy-900">
                      {formatEventDate(event.eventDate)}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-brand-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-400">Venue</p>
                    <p className="text-sm font-medium text-navy-900">{event.venue}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Ticket Checkout Card */}
          <div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-lg sticky top-24">
              <div className="flex items-baseline justify-between pb-4 border-b border-slate-100">
                <div>
                  <p className="text-xs uppercase font-semibold text-slate-400">Ticket Price</p>
                  <p className="text-3xl font-extrabold text-navy-900 mt-0.5">
                    {formatCurrency(event.ticketPrice)}
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                      isSoldOut
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    {isSoldOut ? 'Sold Out' : `${event.availableSeats} available`}
                  </span>
                </div>
              </div>

              <div className="py-5 space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-navy-900 mb-2">
                    Select Tickets
                  </label>
                  <div className="flex items-center justify-between rounded-xl border border-slate-300 p-2">
                    <button
                      type="button"
                      aria-label="Decrease tickets"
                      disabled={tickets <= 1 || isSoldOut}
                      onClick={() => setTickets((t) => Math.max(1, t - 1))}
                      className="w-9 h-9 rounded-lg flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-navy-900 disabled:opacity-40"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="text-lg font-bold text-navy-900">{tickets}</span>
                    <button
                      type="button"
                      aria-label="Increase tickets"
                      disabled={tickets >= event.availableSeats || isSoldOut}
                      onClick={() => setTickets((t) => Math.min(event.availableSeats, t + 1))}
                      className="w-9 h-9 rounded-lg flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-navy-900 disabled:opacity-40"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 p-4 space-y-2 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>
                      {tickets} × {formatCurrency(event.ticketPrice)}
                    </span>
                    <span>{formatCurrency(totalPrice)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-navy-900 text-base pt-2 border-t border-slate-200">
                    <span>Total</span>
                    <span>{formatCurrency(totalPrice)}</span>
                  </div>
                </div>

                {user ? (
                  <button
                    type="button"
                    disabled={isSoldOut}
                    onClick={() => setConfirmOpen(true)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-brand-accent py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 hover:opacity-95 transition disabled:opacity-50"
                  >
                    <Ticket className="w-4 h-4" />
                    {isSoldOut ? 'Sold Out' : 'Book Tickets'}
                  </button>
                ) : (
                  <Link
                    to="/login"
                    state={{ from: `/events/${event.id}` }}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 py-3 text-sm font-semibold text-white hover:bg-brand-600 transition"
                  >
                    Sign in to Book Tickets
                  </Link>
                )}

                <p className="text-xs text-slate-500 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  Original ticket price is locked at confirmation.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Your Booking"
        description={
          <div className="space-y-2">
            <p>
              You are about to reserve <strong>{tickets}</strong> ticket(s) for{' '}
              <strong>{event.name}</strong>.
            </p>
            <p className="font-semibold text-navy-900">Total Charge: {formatCurrency(totalPrice)}</p>
          </div>
        }
        confirmLabel="Confirm Booking"
        isSubmitting={bookingSubmitting}
        onConfirm={handleConfirmBooking}
        onCancel={() => setConfirmOpen(false)}
      />
    </MainLayout>
  );
}
