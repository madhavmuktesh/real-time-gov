import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LogOut, ChevronDown } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../ui/Feedback';
import { Logo, TricolourBar } from './Brand';

const ROLE_LABEL = { citizen: 'Citizen', officer: 'Officer', super_admin: 'Super Admin', office_admin: 'Office Admin' };

const dateline = () => new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/**
 * Gazette-style masthead shared by the citizen and officer apps.
 * `links` render as small-caps tabs on desktop and a bottom tab bar on mobile.
 */
const AppHeader = ({ links = [], right, wide = false }) => {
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
    `relative inline-flex h-16 items-center gap-2 px-3 text-[12px] font-bold uppercase tracking-[0.14em] transition ${
      isActive ? 'text-forest-800 after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:bg-crop-500' : 'text-ink-500 hover:text-ink-900'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 border-b-[3px] border-double border-ink-900/25 bg-paper-50/95 backdrop-blur">
        <TricolourBar />
        <div className={`mx-auto flex h-16 items-center gap-4 ${wide ? 'max-w-[1600px] px-3 sm:px-4 lg:px-6' : 'max-w-7xl px-4 sm:px-6'}`}>
          <Logo to={links[0]?.to || '/'} />

          {links.length > 0 && (
            <nav className="ml-8 hidden items-center md:flex" aria-label="Main">
              {links.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end} className={linkCls}>
                  {Icon && <Icon className="h-4 w-4" />}
                  {label}
                </NavLink>
              ))}
            </nav>
          )}

          <div className="ml-auto flex items-center gap-3">
            <span className="hidden font-serif text-sm italic text-ink-500 xl:inline">{dateline()}</span>
            {right}
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setOpen((o) => !o)}
                className="flex items-center gap-2.5 rounded-lg py-1.5 pl-1.5 pr-2.5 transition hover:bg-ink-900/5"
                aria-haspopup="menu"
                aria-expanded={open}
              >
                <Avatar name={user?.name} size="h-8 w-8 text-xs" />
                <span className="hidden text-left sm:block">
                  <span className="block max-w-[140px] truncate text-sm font-semibold leading-tight text-ink-900">{user?.name}</span>
                  <span className="block text-[10px] font-bold uppercase leading-tight tracking-[0.14em] text-crop-700">{ROLE_LABEL[user?.role]}</span>
                </span>
                <ChevronDown className={`h-4 w-4 text-ink-400 transition ${open ? 'rotate-180' : ''}`} />
              </button>

              {open && (
                <div role="menu" className="glass absolute right-0 mt-2 w-60 overflow-hidden rounded-xl p-1.5 shadow-card-hover">
                  <div className="border-b border-ink-900/10 px-3 py-2.5">
                    <p className="truncate text-sm font-semibold text-ink-900">{user?.name}</p>
                    {user?.email && <p className="truncate text-xs text-ink-500">{user.email}</p>}
                  </div>
                  <button
                    role="menuitem"
                    onClick={handleLogout}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-vermilion-700 transition hover:bg-vermilion-50"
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
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-double border-ink-900/20 bg-paper-50/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Main mobile">
          <div className="flex">
            {links.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] transition ${isActive ? 'text-forest-800' : 'text-ink-400'}`
                }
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
