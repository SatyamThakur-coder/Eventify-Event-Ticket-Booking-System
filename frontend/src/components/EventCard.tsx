import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, ArrowRight } from 'lucide-react';
import type { EventItem } from '../types';
import { FALLBACK_EVENT_IMAGE, formatCurrency, formatEventDate } from '../utils/format';

export function EventCard({ event }: { event: EventItem }) {
  const isSoldOut = event.availableSeats <= 0;

  return (
    <article className="group bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col">
      <div className="relative h-48 overflow-hidden bg-navy-900">
        <img
          src={event.imageUrl || FALLBACK_EVENT_IMAGE}
          alt={event.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/75 via-transparent to-transparent" />
        <span className="absolute top-3 left-3 rounded-full bg-navy-900/85 backdrop-blur-sm px-3 py-1 text-xs font-semibold text-indigo-200 border border-indigo-400/30">
          {event.category}
        </span>
        {isSoldOut ? (
          <span className="absolute top-3 right-3 rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white shadow">
            Sold Out
          </span>
        ) : event.availableSeats <= 10 ? (
          <span className="absolute top-3 right-3 rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-navy-950 shadow">
            Only {event.availableSeats} left
          </span>
        ) : null}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-200">
            {event.eventCode}
          </span>
          <span className="text-lg font-bold text-white">
            {formatCurrency(event.ticketPrice)}
          </span>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <h3 className="text-lg font-bold text-navy-900 line-clamp-1 group-hover:text-brand-600 transition-colors">
          {event.name}
        </h3>
        <p className="text-sm text-slate-600 mt-1.5 line-clamp-2 flex-1">{event.description}</p>

        <div className="mt-4 space-y-2 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-brand-500 shrink-0" />
            <span>{formatEventDate(event.eventDate)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-brand-500 shrink-0" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-brand-500 shrink-0" />
            <span>
              {event.availableSeats} / {event.totalSeats} seats available
            </span>
          </div>
        </div>

        <Link
          to={`/events/${event.id}`}
          className={`mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            isSoldOut
              ? 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              : 'bg-navy-900 text-white hover:bg-brand-600 shadow-sm'
          }`}
        >
          {isSoldOut ? 'View Details (Sold Out)' : 'Book Now'}
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </article>
  );
}
