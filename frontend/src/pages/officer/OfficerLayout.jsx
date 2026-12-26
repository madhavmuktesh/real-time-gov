import { Outlet } from 'react-router-dom';
import { ClipboardCheck, BookOpenText, IdCard } from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import { AuroraBackground } from '../../components/layout/Brand';

const LINKS = [
  { to: '/officer', label: 'Duty', icon: ClipboardCheck, end: true },
  { to: '/officer/history', label: 'Muster roll', icon: BookOpenText },
  { to: '/officer/profile', label: 'Identity', icon: IdCard },
];

const OfficerLayout = () => (
  <div className="min-h-screen">
    <AuroraBackground />
    <AppHeader links={LINKS} />
    <main className="mx-auto max-w-7xl px-4 py-8 pb-28 sm:px-6 md:pb-12">
      <Outlet />
    </main>
  </div>
);

export default OfficerLayout;
