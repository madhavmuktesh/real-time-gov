import { Outlet } from 'react-router-dom';
import { CalendarCheck, History, UserRound } from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import { AuroraBackground } from '../../components/layout/Brand';

const LINKS = [
  { to: '/officer', label: 'Today', icon: CalendarCheck, end: true },
  { to: '/officer/history', label: 'History', icon: History },
  { to: '/officer/profile', label: 'Profile', icon: UserRound },
];

const OfficerLayout = () => (
  <div className="min-h-screen">
    <AuroraBackground intensity="subtle" />
    <AppHeader links={LINKS} />
    <main className="mx-auto max-w-7xl px-4 py-8 pb-28 sm:px-6 md:pb-10">
      <Outlet />
    </main>
  </div>
);

export default OfficerLayout;
