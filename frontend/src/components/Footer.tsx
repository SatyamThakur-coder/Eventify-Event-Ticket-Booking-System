import { Link } from 'react-router-dom';
import { Ticket } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-navy-950 text-slate-400 border-t border-slate-800/80 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-accent flex items-center justify-center">
                <Ticket className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-bold text-white">Eventify</span>
            </div>
            <p className="text-sm text-slate-400 mt-2 max-w-md">
              Discover live concerts, summits, workshops, and unforgettable experiences with real-time transactional seat reservations.
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-sm">
            <Link to="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <Link to="/events" className="hover:text-white transition-colors">
              Explore Events
            </Link>
            <Link to="/bookings" className="hover:text-white transition-colors">
              My Bookings
            </Link>
          </div>
        </div>
        <div className="mt-8 pt-6 border-t border-slate-800/80 text-xs text-slate-500 flex flex-col sm:flex-row justify-between gap-2">
          <span>© {new Date().getFullYear()} Eventify Ticketing Platform. All rights reserved.</span>
          <span>Built with React, TypeScript, Express & PostgreSQL</span>
        </div>
      </div>
    </footer>
  );
}
