import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { AuroraBackground, Logo, Seal, TricolourBar } from './Brand';

const FORMS = {
  brand: { no: 'GC-01', panel: 'bg-forest-800', accent: 'text-crop-300' },
  teal: { no: 'GC-02', panel: 'bg-forest-900', accent: 'text-brass-300' },
  rose: { no: 'GC-09', panel: 'bg-ink-900', accent: 'text-brass-300' },
};

const today = () => new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

/**
 * Every sign-in / sign-up page is presented as an official form: a seal panel
 * on the left, and a numbered form "sheet" on the right.
 */
const AuthShell = ({ eyebrow, title, subtitle, icon: Icon, accent = 'brand', highlights = [], children, footer, backTo = '/', formNo }) => {
  const form = FORMS[accent] || FORMS.brand;

  return (
    <div className="relative flex min-h-screen flex-col">
      <TricolourBar />
      <AuroraBackground />
      <div className="flex flex-1">
        {/* Seal panel */}
        <aside className={`relative hidden w-[42%] overflow-hidden ${form.panel} gap-10 px-12 py-10 text-paper-100 lg:flex lg:flex-col lg:justify-between xl:px-16`}>
          {/* Engraved concentric rings, like a banknote guilloché */}
          <div className="pointer-events-none absolute -right-40 top-1/2 h-[640px] w-[640px] -translate-y-1/2 rounded-full border border-paper-100/[0.06]" />
          <div className="pointer-events-none absolute -right-28 top-1/2 h-[520px] w-[520px] -translate-y-1/2 rounded-full border border-paper-100/[0.06]" />
          <div className="pointer-events-none absolute -right-16 top-1/2 h-[400px] w-[400px] -translate-y-1/2 rounded-full border border-dashed border-brass-300/15" />

          <Logo inverted />

          <div className="relative max-w-md animate-fade-up">
            <Seal size={112} className="mb-8 drop-shadow-[0_6px_0_rgba(0,0,0,.25)] [@media(max-height:860px)]:hidden" />
            {eyebrow && <p className={`mb-3 text-[11px] font-bold uppercase tracking-[0.24em] ${form.accent}`}>{eyebrow}</p>}
            <h2 className="font-serif text-4xl font-semibold leading-[1.08] tracking-tight xl:text-5xl">
              Public service,
              <br />
              <em className="font-normal italic text-brass-200">on the record.</em>
            </h2>
            <ul className="mt-8 space-y-4 border-t border-paper-100/15 pt-6 [@media(max-height:760px)]:space-y-3">
              {highlights.map(({ icon: HIcon, title: hTitle, text }) => (
                <li key={hTitle} className="flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brass-300/40">
                    <HIcon className="h-4 w-4 text-brass-200" />
                  </span>
                  <div>
                    <p className="font-semibold">{hTitle}</p>
                    <p className="mt-0.5 text-sm text-paper-100/65">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative flex items-center gap-2 text-xs text-paper-100/55">
            <ShieldCheck className="h-4 w-4" /> Encrypted connection · Passwords protected with bcrypt
          </p>
        </aside>

        {/* Form sheet */}
        <main className="flex flex-1 flex-col px-4 py-6 sm:px-8">
          <div className="flex items-center justify-between">
            <div className="lg:hidden">
              <Logo />
            </div>
            <Link to={backTo} className="ml-auto inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-semibold text-ink-600 transition hover:bg-ink-900/5 hover:text-ink-900">
              <ArrowLeft className="h-4 w-4" /> Back
            </Link>
          </div>

          <div className="flex flex-1 items-center justify-center py-10">
            <div className="w-full max-w-[460px] animate-fade-up">
              <div className="overflow-hidden rounded-xl border border-ink-900/15 bg-paper-50 shadow-[0_1px_0_rgba(29,29,25,.06),0_24px_48px_-32px_rgba(29,29,25,.45)]">
                {/* Form header band */}
                <div className="flex items-center justify-between border-b border-ink-900/10 bg-paper-200/60 px-6 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-600">
                  <span>Form {formNo || form.no}</span>
                  <span>{today()}</span>
                </div>
                <div className="px-6 pb-7 pt-6 sm:px-8">
                  <div className="mb-7 flex items-start gap-4 border-b-[3px] border-double border-ink-900/20 pb-5">
                    {Icon && (
                      <span className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-forest-700 text-paper-50">
                        <Icon className="h-5 w-5" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <h1 className="serif-title text-[28px] leading-tight">{title}</h1>
                      {subtitle && <p className="mt-1 text-sm text-ink-600">{subtitle}</p>}
                    </div>
                  </div>
                  {children}
                </div>
              </div>
              {footer && <div className="mt-6 text-center text-sm text-ink-600">{footer}</div>}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AuthShell;
