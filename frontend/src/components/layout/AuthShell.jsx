import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { AuroraBackground, Logo } from './Brand';

/**
 * Split-screen layout for every login / signup page: a brand panel with
 * role-specific highlights on large screens, and the form card.
 */
const AuthShell = ({ eyebrow, title, subtitle, icon: Icon, accent = 'brand', highlights = [], children, footer, backTo = '/' }) => {
  const accentCls = accent === 'teal' ? 'from-accent-400 to-emerald-400 shadow-glow-teal' : accent === 'rose' ? 'from-rose-500 to-fuchsia-500' : 'from-brand-500 to-violet-500 shadow-glow';

  return (
    <div className="relative flex min-h-screen">
      <AuroraBackground />

      {/* Brand panel */}
      <aside className="relative hidden w-[46%] flex-col justify-between border-r border-white/[0.06] p-12 lg:flex xl:p-16">
        <Logo />
        <div className="max-w-md animate-fade-up">
          {eyebrow && <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-brand-300">{eyebrow}</p>}
          <h2 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-white xl:text-5xl">
            Public service, <span className="text-gradient">in real time.</span>
          </h2>
          <ul className="mt-10 space-y-5">
            {highlights.map(({ icon: HIcon, title: hTitle, text }) => (
              <li key={hTitle} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
                  <HIcon className="h-5 w-5 text-accent-300" />
                </span>
                <div>
                  <p className="font-semibold text-white">{hTitle}</p>
                  <p className="mt-0.5 text-sm text-slate-400">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-emerald-400" /> Encrypted connection · Passwords hashed with bcrypt
        </p>
      </aside>

      {/* Form */}
      <main className="flex flex-1 flex-col px-4 py-6 sm:px-8">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <Logo />
          </div>
          <Link to={backTo} className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[440px] animate-fade-up">
            <div className="mb-8 text-center">
              {Icon && (
                <div className={`mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${accentCls}`}>
                  <Icon className="h-7 w-7 text-white" />
                </div>
              )}
              <h1 className="text-3xl font-extrabold tracking-tight text-white">{title}</h1>
              {subtitle && <p className="mt-2 text-slate-400">{subtitle}</p>}
            </div>
            <div className="glass rounded-3xl p-6 sm:p-8">{children}</div>
            {footer && <div className="mt-6 text-center text-sm text-slate-400">{footer}</div>}
          </div>
        </div>
      </main>
    </div>
  );
};

export default AuthShell;
