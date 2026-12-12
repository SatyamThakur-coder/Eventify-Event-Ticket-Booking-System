import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Sparkles, ShieldCheck, Zap, ArrowRight, Calendar } from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { EventCard } from '../components/EventCard';
import type { EventItem } from '../types';
import { fetchUpcomingEvents, searchEvents } from '../services/eventService';
import { EVENT_CATEGORIES, extractApiErrorMessage } from '../utils/format';

export function LandingPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const load =
      selectedCategory === 'All'
        ? fetchUpcomingEvents(1, 6)
        : searchEvents({ category: selectedCategory, page: 1, limit: 6 });

    load
      .then((res) => {
        if (active) setEvents(res.events);
      })
      .catch((err) => {
        if (active) setError(extractApiErrorMessage(err, 'Failed to load upcoming events'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCategory]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (selectedCategory !== 'All') params.set('category', selectedCategory);
    navigate(`/events${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const featured = events.slice(0, 3);

  return (
    <MainLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-brand-accent/30 via-navy-900 to-navy-950" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-indigo-500/15 border border-indigo-400/30 px-4 py-1.5 text-xs font-semibold text-indigo-300">
              <Sparkles className="w-3.5 h-3.5" />
              Real-Time Atomic Seat Reservations
            </span>
            <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              Discover Events. <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">Book Your Moments.</span>
            </h1>
            <p className="mt-5 text-lg text-slate-300 max-w-2xl">
              Explore live concerts, engineering summits, comedy showcases, and curated workshops with instant ticket confirmation and zero overselling.
            </p>

            <form onSubmit={handleHeroSearch} className="mt-8 flex flex-col sm:flex-row gap-3 max-w-2xl">
              <div className="relative flex-1">
                <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search concerts, conferences, venues..."
                  className="w-full rounded-xl bg-white/10 border border-white/15 pl-12 pr-4 py-3.5 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white/15 transition"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-brand-500 to-brand-accent px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 hover:opacity-95 transition"
              >
                Explore Events
              </button>
            </form>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-slate-300">
              <div className="flex items-center gap-2.5">
                <Zap className="w-4 h-4 text-indigo-400" />
                <span>Instant e-ticket confirmation</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-indigo-400" />
                <span>Transactional seat locking</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-indigo-400" />
                <span>Hassle-free pre-event cancellation</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Category Filter Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10">
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200/80 p-3 flex flex-wrap gap-2">
          {EVENT_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                selectedCategory === category
                  ? 'bg-navy-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </section>

      {/* Featured & Upcoming Events */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Curated Lineup
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 mt-1">
              {selectedCategory === 'All' ? 'Featured & Upcoming Events' : `${selectedCategory} Events`}
            </h2>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            View all events <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-96 rounded-2xl bg-slate-200 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-700 text-sm">
            {error}
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <p className="text-lg font-semibold text-navy-900">No upcoming events in this category</p>
            <p className="text-sm text-slate-500 mt-1">
              Try selecting another category or view the full events catalog.
            </p>
          </div>
        ) : (
          <>
            {selectedCategory === 'All' && featured.length > 0 && (
              <div className="mb-12">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-4">
                  Featured Highlights
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {featured.map((event) => (
                    <EventCard key={event.id} event={event} />
                  ))}
                </div>
              </div>
            )}

            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-4">
                Upcoming Events
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {events.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            </div>
          </>
        )}
      </section>
    </MainLayout>
  );
}
