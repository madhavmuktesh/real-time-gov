import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Building2, ClipboardCheck, ShieldCheck, Settings, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { AuroraBackground, Seal, TricolourBar } from '../../components/layout/Brand';
import { Plaque } from './Ledger';

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isSuperAdmin = user?.role === 'super_admin';

  const [offices, setOffices] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const refreshOffices = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/offices');
      setOffices(Array.isArray(data?.offices) ? data.offices : []);
    } catch {
      setOffices([]);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get('/admin/offices')
      .then(({ data }) => active && setOffices(Array.isArray(data?.offices) ? data.offices : []))
      .catch(() => active && setOffices([]));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setDrawerOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const registers = [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/officers', label: 'Officers', icon: Users },
    { to: '/admin/offices', label: isSuperAdmin ? 'Offices' : 'My Office', icon: Building2 },
    { to: '/admin/attendance', label: 'Muster Roll', icon: ClipboardCheck },
  ];
  const administration = [...(isSuperAdmin ? [{ to: '/admin/admins', label: 'Administrators', icon: ShieldCheck }] : []), { to: '/admin/settings', label: 'Settings', icon: Settings }];

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const navItem = ({ to, label, icon: Icon, end }) => (
    <NavLink
      key={to}
      to={to}
      end={end}
      className={({ isActive }) =>
        `group relative flex min-h-[44px] items-center gap-3 rounded-md px-3.5 font-serif text-[16px] transition ${
          isActive ? 'bg-paper-100/10 text-paper-50 before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-crop-400' : 'text-paper-100/65 hover:bg-paper-100/5 hover:text-paper-50'
        }`
      }
    >
      <Icon className="h-[17px] w-[17px] shrink-0 opacity-80" />
      {label}
    </NavLink>
  );

  const sidebar = (
    <div className="flex h-full flex-col text-paper-100">
      <TricolourBar />
      <div className="flex items-start justify-between px-5 pb-6 pt-6">
        <Link to="/admin" className="group flex items-center gap-3">
          <Seal size={44} className="shrink-0 rounded-full ring-1 ring-brass-300/40 transition-transform duration-500 group-hover:rotate-[-12deg]" />
          <span className="leading-tight">
            <span className="block font-serif text-xl font-semibold text-paper-50">GovConnect</span>
            <span className="block text-[10px] font-bold uppercase tracking-[0.22em] text-brass-300">Administration</span>
          </span>
        </Link>
        <button
          onClick={() => setDrawerOpen(false)}
          className="-mr-2 flex h-10 w-10 items-center justify-center rounded-md text-paper-100/70 transition hover:bg-paper-100/10 hover:text-paper-50 lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mx-5 mb-6 border-y border-paper-100/15 py-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-paper-100/45">Signed in as</p>
        <p className="mt-1 truncate font-serif text-lg text-paper-50">{user?.name}</p>
        <Plaque tone="dark" className="mt-2">
          {isSuperAdmin ? 'Super Administrator' : 'Office Administrator'}
        </Plaque>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3" aria-label="Admin">
        <div>
          <p className="mb-2 px-3.5 text-[10px] font-bold uppercase tracking-[0.22em] text-paper-100/40">Registers</p>
          <div className="space-y-0.5">{registers.map(navItem)}</div>
        </div>
        <div>
          <p className="mb-2 px-3.5 text-[10px] font-bold uppercase tracking-[0.22em] text-paper-100/40">Administration</p>
          <div className="space-y-0.5">{administration.map(navItem)}</div>
        </div>
      </nav>

      <div className="border-t border-paper-100/15 p-3">
        <button
          onClick={handleLogout}
          className="flex min-h-[44px] w-full items-center gap-3 rounded-md px-3.5 text-sm font-semibold text-vermilion-200 transition hover:bg-vermilion-500/15 hover:text-vermilion-100"
        >
          <LogOut className="h-[17px] w-[17px]" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <AuroraBackground />

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-forest-900 shadow-[1px_0_0_rgba(0,0,0,.25)] lg:block">{sidebar}</aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 border-b-[3px] border-double border-ink-900/25 bg-paper-50/95 backdrop-blur lg:hidden">
        <TricolourBar />
        <div className="flex h-16 items-center gap-3 px-4">
          <button
            onClick={() => setDrawerOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-md text-ink-700 transition hover:bg-ink-900/5"
            aria-label="Open menu"
            aria-expanded={drawerOpen}
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/admin" className="flex items-center gap-2.5">
            <Seal size={34} />
            <span className="leading-tight">
              <span className="block font-serif text-lg font-semibold text-ink-900">GovConnect</span>
              <span className="block text-[9px] font-bold uppercase tracking-[0.22em] text-crop-700">Administration</span>
            </span>
          </Link>
        </div>
      </header>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-slate-900/40 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} aria-hidden />
          {/* Any link tap inside the drawer navigates, so close it */}
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] animate-slide-in-right bg-forest-900" onClick={(e) => e.target.closest('a') && setDrawerOpen(false)}>
            {sidebar}
          </aside>
        </div>
      )}

      <main className="lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          <Outlet context={{ isSuperAdmin, user, offices, refreshOffices }} />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
