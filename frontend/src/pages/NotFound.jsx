import { useLocation } from 'react-router-dom';
import { Home, BookOpen } from 'lucide-react';
import { useAuth, homeFor } from '../context/AuthContext';
import { AuroraBackground, Logo, Seal, TricolourBar } from '../components/layout/Brand';
import { Stamp } from '../components/ui/Classic';
import Button from '../components/ui/Button';

const NotFound = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();

  return (
    <div className="relative flex min-h-screen flex-col">
      <TricolourBar />
      <AuroraBackground />
      <div className="px-4 py-5 sm:px-6">
        <Logo />
      </div>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <article className="relative w-full max-w-xl animate-fade-up overflow-hidden rounded-xl border border-ink-900/15 bg-paper-50 shadow-[0_24px_48px_-32px_rgba(29,29,25,.45)]">
          <div className="flex items-center justify-between border-b border-ink-900/10 bg-paper-200/60 px-6 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-600">
            <span>Public notice</span>
            <span>Ref. No. 404</span>
          </div>

          <div className="px-6 py-8 sm:px-10 sm:py-10">
            <div className="flex items-start gap-5 border-b-[3px] border-double border-ink-900/20 pb-6">
              <Seal size={64} className="shrink-0" />
              <div className="min-w-0">
                <p className="eyebrow">Records department</p>
                <h1 className="serif-title mt-1 text-3xl leading-tight sm:text-4xl">Record not found</h1>
              </div>
            </div>

            <p className="mt-6 leading-relaxed text-ink-700">
              No page is registered at the address you requested. It may have been moved, retired from the register, or the link may contain a typing
              error.
            </p>
            <p className="mt-4 break-all rounded-md border border-dashed border-ink-900/20 bg-paper-100 px-3 py-2 font-mono text-xs text-ink-600">{pathname}</p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button to="/" icon={Home}>
                Return to front page
              </Button>
              {user && (
                <Button to={homeFor(user.role)} variant="secondary" icon={BookOpen}>
                  Open my register
                </Button>
              )}
            </div>
          </div>

          <Stamp tone="vermilion" className="absolute right-6 top-14 text-base sm:right-10 sm:top-16 sm:text-lg">
            Not on file
          </Stamp>
        </article>
      </main>
    </div>
  );
};

export default NotFound;
