import { Link } from 'react-router-dom';
import { Landmark } from 'lucide-react';

export const Logo = ({ to = '/', compact = false, className = '' }) => (
  <Link to={to} className={`group inline-flex items-center gap-2.5 ${className}`} aria-label="GovConnect home">
    <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-brand-gradient shadow-glow transition-transform duration-300 group-hover:rotate-[-6deg] group-hover:scale-105">
      <Landmark className="h-[18px] w-[18px] text-white" strokeWidth={2.4} />
      <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-ink-950 bg-emerald-400" />
    </span>
    {!compact && (
      <span className="text-lg font-extrabold tracking-tight text-white">
        Gov<span className="text-gradient">Connect</span>
      </span>
    )}
  </Link>
);

/** Animated aurora + grid backdrop used behind every page. */
export const AuroraBackground = ({ intensity = 'normal' }) => (
  <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
    <div className="absolute inset-0 bg-ink-950" />
    <div
      className={`absolute -left-[10%] -top-[20%] h-[60vw] w-[60vw] animate-aurora rounded-full bg-brand-600/25 blur-[120px] ${intensity === 'subtle' ? 'opacity-50' : ''}`}
    />
    <div
      className={`absolute -right-[15%] top-[10%] h-[50vw] w-[50vw] animate-aurora rounded-full bg-accent-500/15 blur-[120px] [animation-delay:-6s] ${intensity === 'subtle' ? 'opacity-50' : ''}`}
    />
    <div className="absolute bottom-[-30%] left-[20%] h-[45vw] w-[45vw] animate-aurora rounded-full bg-violet-600/15 blur-[120px] [animation-delay:-12s]" />
    <div className="grid-bg absolute inset-0" />
  </div>
);
