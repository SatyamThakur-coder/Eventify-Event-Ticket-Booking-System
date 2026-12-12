import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Ticket, Menu, X, ShieldCheck, LogOut, CalendarDays } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-indigo-400' : 'text-slate-300 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-navy-900/95 backdrop-blur-md border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-accent flex items-center justify-center shadow-md shadow-indigo-500/25 group-hover:scale-105 transition-transform">
              <Ticket className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">Eventify</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7">
            <NavLink to="/" end className={navClass}>
              Home
            </NavLink>
            <NavLink to="/events" className={navClass}>
              Events
            </NavLink>
            {user && (
              <NavLink to="/bookings" className={navClass}>
                My Bookings
              </NavLink>
            )}
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin" className={navClass}>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-400" />
                  Admin Dashboard
                </span>
              </NavLink>
            )}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-medium text-white leading-none">{user.name}</p>
                  <p className="text-xs text-indigo-300 mt-0.5">{user.role}</p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-navy-800 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-4 py-2 text-sm font-medium text-slate-200 hover:text-white hover:bg-navy-800 transition"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-gradient-to-r from-brand-500 to-brand-accent px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 hover:opacity-95 transition"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="md:hidden text-slate-300 hover:text-white p-2"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800 bg-navy-900 px-4 py-4 space-y-3">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-medium text-slate-200 hover:text-white py-1"
          >
            Home
          </Link>
          <Link
            to="/events"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2 text-sm font-medium text-slate-200 hover:text-white py-1"
          >
            <CalendarDays className="w-4 h-4" /> Events
          </Link>
          {user && (
            <Link
              to="/bookings"
              onClick={() => setMobileOpen(false)}
              className="block text-sm font-medium text-slate-200 hover:text-white py-1"
            >
              My Bookings
            </Link>
          )}
          {user?.role === 'ADMIN' && (
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="block text-sm font-medium text-indigo-300 hover:text-indigo-200 py-1"
            >
              Admin Dashboard
            </Link>
          )}
          <div className="pt-2 border-t border-slate-800 flex gap-3">
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full rounded-lg border border-slate-700 py-2 text-sm font-medium text-white"
              >
                Logout ({user.name})
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center rounded-lg border border-slate-700 py-2 text-sm font-medium text-white"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center rounded-lg bg-brand-600 py-2 text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
