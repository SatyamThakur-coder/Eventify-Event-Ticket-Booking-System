import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Calendar,
  Ticket,
  Layers,
  Plus,
  Pencil,
  Trash2,
  Armchair,
  X,
} from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { AdminOverview, EventItem } from '../types';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  fetchAdminOverview,
  updateEvent,
} from '../services/eventService';
import {
  addSeatsSchema,
  eventFormSchema,
  type AddSeatsFormValues,
  type EventFormValues,
} from '../validation/schemas';
import { useToast } from '../context/ToastContext';
import { extractApiErrorMessage, formatCurrency, formatEventDate } from '../utils/format';

function toLocalDateTimeInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

export function AdminDashboardPage() {
  const { showToast } = useToast();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const eventForm = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
  });

  const seatsForm = useForm<AddSeatsFormValues>({
    resolver: zodResolver(addSeatsSchema),
    defaultValues: { seats: 20 },
  });

  const loadOverview = useCallback(() => {
    setLoading(true);
    fetchAdminOverview()
      .then((data) => setOverview(data))
      .catch((err) => showToast('error', extractApiErrorMessage(err, 'Failed to load admin data')))
      .finally(() => setLoading(false));
  }, [showToast]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const openCreateModal = () => {
    setEditingEvent(null);
    eventForm.reset({
      eventCode: '',
      name: '',
      description: '',
      venue: '',
      category: 'Technology',
      eventDate: '',
      ticketPrice: 50,
      totalSeats: 100,
      imageUrl: '',
    });
    setFormOpen(true);
  };

  const openEditModal = (ev: EventItem) => {
    setEditingEvent(ev);
    eventForm.reset({
      eventCode: ev.eventCode,
      name: ev.name,
      description: ev.description,
      venue: ev.venue,
      category: ev.category,
      eventDate: toLocalDateTimeInput(ev.eventDate),
      ticketPrice: ev.ticketPrice,
      totalSeats: ev.totalSeats,
      imageUrl: ev.imageUrl || '',
    });
    setFormOpen(true);
  };

  const onSubmitEvent = async (values: EventFormValues) => {
    try {
      if (editingEvent) {
        await updateEvent(editingEvent.id, values);
        showToast('success', 'Event updated successfully.');
      } else {
        await createEvent(values);
        showToast('success', 'Event created successfully.');
      }
      setFormOpen(false);
      loadOverview();
    } catch (err) {
      showToast('error', extractApiErrorMessage(err, 'Failed to save event'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteEvent(deleteTarget.id);
      showToast('success', `Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      loadOverview();
    } catch (err) {
      showToast('error', extractApiErrorMessage(err, 'Cannot delete event'));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const onSubmitSeats = async (values: AddSeatsFormValues) => {
    if (!seatsTarget) return;
    try {
      await addEventSeats(seatsTarget.id, values.seats);
      showToast('success', `Added ${values.seats} seats to ${seatsTarget.name}.`);
      setSeatsTarget(null);
      loadOverview();
    } catch (err) {
      showToast('error', extractApiErrorMessage(err, 'Failed to add seats'));
    }
  };

  return (
    <MainLayout>
      <div className="bg-navy-900 text-white py-10 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
            <p className="text-slate-300 mt-1 text-sm">
              Manage events, monitor ticket inventory, and adjust capacity safely.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-brand-accent px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:opacity-95 transition"
          >
            <Plus className="w-4 h-4" /> Create Event
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-brand-600 flex items-center justify-center">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Total Events</p>
              <p className="text-2xl font-extrabold text-navy-900">
                {overview?.stats.totalEvents ?? 0}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-50 text-brand-accent flex items-center justify-center">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Total Bookings</p>
              <p className="text-2xl font-extrabold text-navy-900">
                {overview?.stats.totalBookings ?? 0}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Ticket className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Total Tickets Booked</p>
              <p className="text-2xl font-extrabold text-navy-900">
                {overview?.stats.totalTicketsBooked ?? 0}
              </p>
            </div>
          </div>
        </div>

        {/* Event Management Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-lg font-bold text-navy-900">Event Management</h2>
          </div>

          {loading ? (
            <div className="p-8 space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-12 bg-slate-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : !overview || overview.events.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              No events created yet. Click &quot;Create Event&quot; to publish one.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3.5">Event</th>
                    <th className="px-6 py-3.5">Date & Venue</th>
                    <th className="px-6 py-3.5">Price</th>
                    <th className="px-6 py-3.5">Seats</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overview.events.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4">
                        <p className="font-bold text-navy-900">{ev.name}</p>
                        <p className="text-xs text-slate-500 font-mono">
                          {ev.eventCode} · {ev.category}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-slate-700">{formatEventDate(ev.eventDate)}</p>
                        <p className="text-xs text-slate-500">{ev.venue}</p>
                      </td>
                      <td className="px-6 py-4 font-semibold text-navy-900">
                        {formatCurrency(ev.ticketPrice)}
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-semibold text-navy-900">{ev.availableSeats}</span>
                        <span className="text-slate-400"> / {ev.totalSeats}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              seatsForm.reset({ seats: 20 });
                              setSeatsTarget(ev);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-brand-600 hover:bg-indigo-100"
                            title="Add seats"
                          >
                            <Armchair className="w-3.5 h-3.5" /> Add Seats
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(ev)}
                            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                            aria-label={`Edit ${ev.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(ev)}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                            aria-label={`Delete ${ev.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Event Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 my-8">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-xl font-bold text-navy-900">
                {editingEvent ? 'Edit Event' : 'Create New Event'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={eventForm.handleSubmit(onSubmitEvent)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">
                    Event Code
                  </label>
                  <input
                    type="text"
                    {...eventForm.register('eventCode')}
                    placeholder="EVT-2026-99"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  {eventForm.formState.errors.eventCode && (
                    <p className="text-xs text-rose-600 mt-1">
                      {eventForm.formState.errors.eventCode.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">Category</label>
                  <select
                    {...eventForm.register('category')}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="Music">Music</option>
                    <option value="Technology">Technology</option>
                    <option value="Arts">Arts</option>
                    <option value="Comedy">Comedy</option>
                    <option value="Sports">Sports</option>
                    <option value="Workshop">Workshop</option>
                    <option value="Business">Business</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">Event Name</label>
                <input
                  type="text"
                  {...eventForm.register('name')}
                  placeholder="Cloud Engineering Summit"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                {eventForm.formState.errors.name && (
                  <p className="text-xs text-rose-600 mt-1">
                    {eventForm.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  {...eventForm.register('description')}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                {eventForm.formState.errors.description && (
                  <p className="text-xs text-rose-600 mt-1">
                    {eventForm.formState.errors.description.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">Venue</label>
                  <input
                    type="text"
                    {...eventForm.register('venue')}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">
                    Event Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    {...eventForm.register('eventDate')}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">
                    Ticket Price ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    {...eventForm.register('ticketPrice')}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">
                    Total Seats
                  </label>
                  <input
                    type="number"
                    {...eventForm.register('totalSeats')}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">
                  Image URL (Optional)
                </label>
                <input
                  type="url"
                  {...eventForm.register('imageUrl')}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={eventForm.formState.isSubmitting}
                  className="rounded-xl bg-gradient-to-r from-brand-500 to-brand-accent px-5 py-2 text-sm font-semibold text-white"
                >
                  {eventForm.formState.isSubmitting
                    ? 'Saving...'
                    : editingEvent
                      ? 'Save Changes'
                      : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Seats Modal */}
      {seatsTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-bold text-navy-900">Add Seats</h3>
            <p className="text-xs text-slate-500 mt-1">
              Increase total & available capacity for <strong>{seatsTarget.name}</strong>.
            </p>
            <form onSubmit={seatsForm.handleSubmit(onSubmitSeats)} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-navy-900 mb-1">
                  Additional Seats
                </label>
                <input
                  type="number"
                  min={1}
                  {...seatsForm.register('seats')}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                {seatsForm.formState.errors.seats && (
                  <p className="text-xs text-rose-600 mt-1">
                    {seatsForm.formState.errors.seats.message}
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSeatsTarget(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={seatsForm.formState.isSubmitting}
                  className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
                >
                  Add Seats
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Event"
        description={
          deleteTarget ? (
            <p>
              Are you sure you want to delete <strong>{deleteTarget.name}</strong>? Events with
              existing bookings are protected from deletion.
            </p>
          ) : null
        }
        confirmLabel="Delete Event"
        confirmVariant="danger"
        isSubmitting={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </MainLayout>
  );
}
