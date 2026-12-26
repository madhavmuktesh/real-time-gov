// Small building blocks shared by the admin "Ledger" pages.

const dateline = () => new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/** Page masthead: eyebrow, serif title, dateline and a double rule. */
export const Masthead = ({ eyebrow, title, subtitle, actions }) => (
  <header className="border-b-[3px] border-double border-ink-900/25 pb-5">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <span className="hidden h-3 w-px bg-ink-900/20 sm:block" aria-hidden />
          <p className="font-serif text-sm italic text-ink-500">{dateline()}</p>
        </div>
        <h1 className="serif-title mt-2 text-3xl leading-tight sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-ink-600">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  </header>
);

/** Brass small-caps plaque, e.g. for roles. */
export const Plaque = ({ children, tone = 'brass', className = '' }) => {
  const tones = {
    brass: 'border-brass-300 bg-brass-50 text-brass-800',
    forest: 'border-forest-300 bg-forest-50 text-forest-800',
    dark: 'border-brass-300/50 bg-transparent text-brass-200',
  };
  return (
    <span className={`inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
};

/** Ledger section card with a small-caps heading bar. */
export const LedgerCard = ({ title, icon: Icon, aside, children, className = '', bodyClassName = 'p-5' }) => (
  <section className={`overflow-hidden rounded-xl border border-ink-900/12 bg-paper-50 shadow-card ${className}`}>
    {title && (
      <div className="flex items-center justify-between gap-3 border-b border-ink-900/10 bg-paper-200/50 px-5 py-3">
        <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-ink-700">
          {Icon && <Icon className="h-4 w-4 text-crop-700" />}
          {title}
        </h2>
        {aside}
      </div>
    )}
    <div className={bodyClassName}>{children}</div>
  </section>
);
