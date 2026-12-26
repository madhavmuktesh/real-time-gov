import { Home, Compass } from 'lucide-react';
import { useAuth, homeFor } from '../context/AuthContext';
import { AuroraBackground, Logo } from '../components/layout/Brand';
import Button from '../components/ui/Button';

const NotFound = () => {
  const { user } = useAuth();
  return (
    <div className="relative flex min-h-screen flex-col px-4 py-6 sm:px-6">
      <AuroraBackground intensity="subtle" />
      <Logo />
      <main className="flex flex-1 flex-col items-center justify-center text-center">
        <div className="relative animate-fade-up">
          <p className="select-none text-[8rem] font-extrabold leading-none tracking-tighter text-slate-900/[0.04] sm:text-[12rem]" aria-hidden>
            404
          </p>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex h-20 w-20 animate-float items-center justify-center rounded-3xl bg-brand-gradient shadow-glow">
              <Compass className="h-10 w-10 text-white" />
            </div>
          </div>
        </div>
        <h1 className="mt-4 animate-fade-up text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">This page took the day off</h1>
        <p className="mt-3 max-w-md animate-fade-up text-slate-500">The page you&apos;re looking for doesn&apos;t exist or has moved. Let&apos;s get you back on track.</p>
        <div className="mt-8 flex animate-fade-up flex-col gap-3 sm:flex-row">
          <Button to="/" icon={Home}>
            Back to home
          </Button>
          {user && (
            <Button to={homeFor(user.role)} variant="secondary">
              Open my dashboard
            </Button>
          )}
        </div>
      </main>
    </div>
  );
};

export default NotFound;
