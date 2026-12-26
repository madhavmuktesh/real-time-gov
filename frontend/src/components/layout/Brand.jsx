import { useId } from 'react';
import { Link } from 'react-router-dom';

/** The official seal: a dotted brass ring, circular lettering and the civic building. */
export const Seal = ({ size = 40, className = '', ring = 'GOVCONNECT · PUBLIC SERVICE REGISTER · ' }) => {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden>
      <defs>
        <path id={`ring-${id}`} d="M50,50 m-36,0 a36,36 0 1,1 72,0 a36,36 0 1,1 -72,0" />
      </defs>
      <circle cx="50" cy="50" r="49" fill="#1f482c" />
      <circle cx="50" cy="50" r="45" fill="none" stroke="#d9b55e" strokeWidth="1" />
      {size >= 56 && (
        <text fill="#f1ead7" fontSize="8.2" fontFamily="'Public Sans', sans-serif" fontWeight="700" letterSpacing="1.6">
          <textPath href={`#ring-${id}`}>{ring.repeat(2)}</textPath>
        </text>
      )}
      <circle cx="50" cy="50" r={size >= 56 ? 27 : 36} fill="#f8f4e9" stroke="#d9b55e" strokeWidth="1" />
      <g transform={`translate(50 50) scale(${size >= 56 ? 0.82 : 1.05}) translate(-50 -50)`} fill="#1f482c">
        <path d="M50 30 33 38.5v3.5h34v-3.5L50 30Z" />
        <rect x="36" y="45" width="4.5" height="14" />
        <rect x="44" y="45" width="4.5" height="14" />
        <rect x="51.5" y="45" width="4.5" height="14" />
        <rect x="59.5" y="45" width="4.5" height="14" />
        <rect x="33" y="61" width="34" height="4.5" />
      </g>
    </svg>
  );
};

export const Logo = ({ to = '/', compact = false, className = '', inverted = false }) => (
  <Link to={to} className={`group inline-flex items-center gap-3 ${className}`} aria-label="GovConnect home">
    <Seal size={38} className="shrink-0 transition-transform duration-500 group-hover:rotate-[-12deg]" />
    {!compact && (
      <span className="leading-none">
        <span className={`block font-serif text-[21px] font-semibold tracking-tight ${inverted ? 'text-paper-50' : 'text-ink-900'}`}>GovConnect</span>
        <span className={`mt-1 block text-[9.5px] font-bold uppercase tracking-[0.24em] ${inverted ? 'text-brass-300' : 'text-crop-700'}`}>
          Public Service Register
        </span>
      </span>
    )}
  </Link>
);

/** Thin national-colour strip shown at the very top of every page. */
export const TricolourBar = ({ className = '' }) => <div className={`h-[3px] w-full bg-tricolour ${className}`} aria-hidden />;

/** Quiet paper backdrop with a soft vignette — no colour blobs. */
export const AuroraBackground = () => (
  <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden>
    <div className="absolute inset-0 bg-paper-100" />
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,.55),transparent_60%)]" />
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(31,72,44,.06),transparent_55%)]" />
  </div>
);

/** Gazette-style heading: eyebrow, serif title, optional subtitle. */
export const SectionTitle = ({ eyebrow, title, subtitle, align = 'left', className = '' }) => (
  <div className={`${align === 'center' ? 'text-center' : ''} ${className}`}>
    {eyebrow && <p className="eyebrow">{eyebrow}</p>}
    <h2 className="serif-title mt-2 text-3xl sm:text-4xl">{title}</h2>
    {subtitle && <p className={`mt-3 text-ink-600 ${align === 'center' ? 'mx-auto max-w-2xl' : 'max-w-2xl'}`}>{subtitle}</p>}
  </div>
);
