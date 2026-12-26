import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Building2, ClipboardCheck, ShieldCheck, Settings, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { AuroraBackground, Logo } from '../../components/layout/Brand';
import { Avatar, Badge } from '../../components/ui/Feedback';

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

  const links = [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/officers', label: 'Officers', icon: Users },
    { to: '/admin/offices', label: isSuperAdmin ? 'Offices' : 'My Office', icon: Building2 },
    { to: '/admin/attendance', label: 'Attendance', icon: ClipboardCheck },
    ...(isSuperAdmin ? [{ to: '/admin/admins', label: 'Admins', icon: ShieldCheck }] : []),
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pb-5 pt-6">
        <Logo to="/admin" />
        <button
          onClick={() => setDrawerOpen(false)}
          className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mx-4 mb-5 flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3">
        <Avatar name={user?.name} size="h-10 w-10 text-sm" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
          <Badge tone={isSuperAdmin ? 'brand' : 'teal'} className="mt-1">
            {isSuperAdmin ? 'Super Admin' : 'Office Admin'}
          </Badge>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Admin">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? 'bg-gradient-to-r from-brand-500/20 to-transparent text-white shadow-[inset_2px_0_0_0_#818cf8]'
                  : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px]" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/[0.06] p-3">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/10"
        >
          <LogOut className="h-[18px] w-[18px]" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <AuroraBackground intensity="subtle" />

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-white/[0.06] bg-ink-950/70 backdrop-blur-xl lg:block">
        {sidebar}
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-white/[0.06] bg-ink-950/80 px-4 backdrop-blur-xl lg:hidden">
        <button
          onClick={() => setDrawerOpen(true)}
          className="rounded-lg p-2 text-slate-300 transition hover:bg-white/5"
          aria-label="Open menu"
          aria-expanded={drawerOpen}
        >
          <Menu className="h-5 w-5" />
        </button>
        <Logo to="/admin" />
      </header>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-ink-950/80 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} aria-hidden />
          {/* Any link tap inside the drawer navigates, so close it */}
          <aside
            className="absolute inset-y-0 left-0 w-72 max-w-[85vw] animate-slide-in-right border-r border-white/[0.06] bg-ink-900"
            onClick={(e) => e.target.closest('a') && setDrawerOpen(false)}
          >
            {sidebar}
          </aside>
        </div>
      )}

      <main className="lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          <Outlet context={{ isSuperAdmin, user, offices, refreshOffices }} />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
