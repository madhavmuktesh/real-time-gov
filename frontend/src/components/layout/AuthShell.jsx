import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { AuroraBackground, Logo, TricolourBar } from './Brand';

const ACCENTS = {
  brand: { icon: 'from-brand-600 to-brand-400 shadow-glow', panel: 'from-brand-700 via-brand-600 to-brand-500' },
  teal: { icon: 'from-accent-600 to-accent-400 shadow-glow-teal', panel: 'from-accent-700 via-accent-600 to-brand-600' },
  rose: { icon: 'from-slate-800 to-slate-600 shadow-card-hover', panel: 'from-slate-900 via-slate-800 to-brand-900' },
};

/**
 * Split-screen layout for every login / signup page: a coloured brand panel
 * with role-specific highlights on large screens, and the form card.
 */
const AuthShell = ({ eyebrow, title, subtitle, icon: Icon, accent = 'brand', highlights = [], children, footer, backTo = '/' }) => {
  const a = ACCENTS[accent] || ACCENTS.brand;

  return (
    <div className="relative flex min-h-screen flex-col">
      <TricolourBar />
      <AuroraBackground />
      <div className="flex flex-1">
        {/* Brand panel */}
        <aside className={`relative hidden w-[44%] overflow-hidden bg-gradient-to-br ${a.panel} p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16`}>
          <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
          <div className="relative inline-flex w-fit items-center gap-2.5 rounded-2xl bg-white/95 px-3 py-2 shadow-lg">
            <Logo />
          </div>
          <div className="relative max-w-md animate-fade-up">
            {eyebrow && <p className="mb-4 text-sm font-bold uppercase tracking-[0.2em] text-white/70">{eyebrow}</p>}
            <h2 className="text-4xl font-extrabold leading-[1.1] tracking-tight xl:text-5xl">Public service, in real time.</h2>
            <ul className="mt-10 space-y-5">
              {highlights.map(({ icon: HIcon, title: hTitle, text }) => (
                <li key={hTitle} className="flex gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                    <HIcon className="h-5 w-5 text-white" />
                  </span>
                  <div>
                    <p className="font-semibold">{hTitle}</p>
                    <p className="mt-0.5 text-sm text-white/75">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <p className="relative flex items-center gap-2 text-xs text-white/70">
            <ShieldCheck className="h-4 w-4" /> Encrypted connection · Passwords protected with bcrypt
          </p>
        </aside>

        {/* Form */}
        <main className="flex flex-1 flex-col px-4 py-6 sm:px-8">
          <div className="flex items-center justify-between">
            <div className="lg:hidden">
              <Logo />
            </div>
            <Link to={backTo} className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white hover:text-slate-900 hover:shadow-sm">
              <ArrowLeft className="h-4 w-4" /> Back
            </Link>
          </div>

          <div className="flex flex-1 items-center justify-center py-10">
            <div className="w-full max-w-[440px] animate-fade-up">
              <div className="mb-8 text-center">
                {Icon && (
                  <div className={`mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${a.icon}`}>
                    <Icon className="h-7 w-7 text-white" />
                  </div>
                )}
                <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{title}</h1>
                {subtitle && <p className="mt-2 text-slate-600">{subtitle}</p>}
              </div>
              <div className="glass rounded-3xl p-6 sm:p-8">{children}</div>
              {footer && <div className="mt-6 text-center text-sm text-slate-600">{footer}</div>}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AuthShell;
