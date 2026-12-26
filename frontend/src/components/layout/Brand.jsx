import { Link } from 'react-router-dom';
import { Landmark } from 'lucide-react';

export const Logo = ({ to = '/', compact = false, className = '' }) => (
  <Link to={to} className={`group inline-flex items-center gap-2.5 ${className}`} aria-label="GovConnect home">
    <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-brand-gradient shadow-glow transition-transform duration-300 group-hover:rotate-[-6deg] group-hover:scale-105">
      <Landmark className="h-[18px] w-[18px] text-white" strokeWidth={2.4} />
      <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
    </span>
    {!compact && (
      <span className="leading-none">
        <span className="block text-lg font-extrabold tracking-tight text-slate-900">
          Gov<span className="text-gradient">Connect</span>
        </span>
        <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Public Service Portal</span>
      </span>
    )}
  </Link>
);

/** Thin national-colour strip shown at the very top of every page. */
export const TricolourBar = ({ className = '' }) => <div className={`h-1 w-full bg-tricolour ${className}`} aria-hidden />;

/** Soft, light backdrop: gentle colour washes + a faint dot grid. */
export const AuroraBackground = ({ intensity = 'normal' }) => (
  <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
    <div className="absolute inset-0 bg-slate-50" />
    <div className={`absolute -left-[10%] -top-[25%] h-[55vw] w-[55vw] animate-aurora rounded-full bg-brand-200/50 blur-[120px] ${intensity === 'subtle' ? 'opacity-50' : ''}`} />
    <div
      className={`absolute -right-[15%] top-[5%] h-[45vw] w-[45vw] animate-aurora rounded-full bg-accent-100/70 blur-[120px] [animation-delay:-8s] ${intensity === 'subtle' ? 'opacity-50' : ''}`}
    />
    <div className="absolute bottom-[-35%] left-[25%] h-[40vw] w-[40vw] rounded-full bg-amber-100/40 blur-[120px]" />
    <div className="grid-bg absolute inset-0" />
  </div>
);
