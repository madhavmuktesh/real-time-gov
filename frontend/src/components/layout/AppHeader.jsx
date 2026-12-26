import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LogOut, ChevronDown } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../ui/Feedback';
import { Logo, TricolourBar } from './Brand';

const ROLE_LABEL = { citizen: 'Citizen', officer: 'Officer', super_admin: 'Super Admin', office_admin: 'Office Admin' };

/**
 * Sticky top bar shared by the citizen and officer apps.
 * `links` renders as tabs on desktop and a bottom tab bar on mobile.
 */
const AppHeader = ({ links = [], right }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => !menuRef.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const linkCls = ({ isActive }) =>
    `inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
      isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/85 backdrop-blur-xl">
        <TricolourBar />
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Logo to={links[0]?.to || '/'} />

          {links.length > 0 && (
            <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Main">
              {links.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end} className={linkCls}>
                  {Icon && <Icon className="h-4 w-4" />}
                  {label}
                </NavLink>
              ))}
            </nav>
          )}

          <div className="ml-auto flex items-center gap-2">
            {right}
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setOpen((o) => !o)}
                className="flex items-center gap-2.5 rounded-xl py-1.5 pl-1.5 pr-2.5 transition hover:bg-slate-100"
                aria-haspopup="menu"
                aria-expanded={open}
              >
                <Avatar name={user?.name} size="h-8 w-8 text-xs" />
                <span className="hidden text-left sm:block">
                  <span className="block max-w-[140px] truncate text-sm font-semibold leading-tight text-slate-900">{user?.name}</span>
                  <span className="block text-[11px] leading-tight text-slate-500">{ROLE_LABEL[user?.role]}</span>
                </span>
                <ChevronDown className={`h-4 w-4 text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
              </button>

              {open && (
                <div role="menu" className="glass absolute right-0 mt-2 w-60 animate-scale-in overflow-hidden rounded-2xl p-1.5 shadow-card-hover">
                  <div className="border-b border-slate-100 px-3 py-2.5">
                    <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
                    {user?.email && <p className="truncate text-xs text-slate-500">{user.email}</p>}
                  </div>
                  <button
                    role="menuitem"
                    onClick={handleLogout}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar */}
      {links.length > 1 && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden" aria-label="Main mobile">
          <div className="flex">
            {links.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => `flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition ${isActive ? 'text-brand-700' : 'text-slate-500'}`}
              >
                {Icon && <Icon className="h-5 w-5" />}
                {label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </>
  );
};

export default AppHeader;
