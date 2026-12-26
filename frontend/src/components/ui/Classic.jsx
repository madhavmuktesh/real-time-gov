// Signature "Civic Register" pieces: split-flap board, rubber stamp, perforation, ticker.
import { statusMeta } from '../../lib/format';

const FLAP_TONES = {
  crop: 'text-crop-300',
  brass: 'text-brass-300',
  steel: 'text-steel-200',
  ink: 'text-ink-400',
  paper: 'text-paper-100',
};

/**
 * Railway-style split-flap text. Each character sits on its own little board;
 * when the text changes, the cells re-mount and play the flip animation.
 */
export const FlapText = ({ text = '', length, tone = 'paper', size = 'sm', className = '' }) => {
  const chars = (length ? text.toUpperCase().padEnd(length, ' ').slice(0, length) : text.toUpperCase()).split('');
  const cell = size === 'lg' ? 'h-11 w-8 text-2xl sm:h-14 sm:w-10 sm:text-3xl' : size === 'md' ? 'h-8 w-6 text-base' : 'h-6 w-[18px] text-[13px]';
  return (
    <span className={`inline-flex gap-[2px] [perspective:400px] ${className}`} aria-label={text}>
      {chars.map((ch, i) => (
        <span
          key={`${i}-${ch}-${text}`}
          aria-hidden
          style={{ animationDelay: `${i * 28}ms` }}
          className={`relative inline-flex origin-center animate-flap items-center justify-center rounded-[3px] bg-forest-950 font-mono font-semibold shadow-[inset_0_-1px_0_rgba(255,255,255,.06),0_1px_0_rgba(0,0,0,.35)] ${cell} ${FLAP_TONES[tone]}`}
        >
          {ch === ' ' ? ' ' : ch}
          {/* the hinge line across the middle of each flap */}
          <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/50" />
        </span>
      ))}
    </span>
  );
};

const STATUS_TONE = { Working: 'crop', 'Field Duty': 'brass', 'On Break': 'steel', Inactive: 'ink' };

/** An officer's status as a split-flap board segment, e.g. AVAILABLE / FIELD DUTY. */
export const FlapStatus = ({ status, size = 'sm', className = '' }) => (
  <FlapText text={statusMeta(status).board} length={10} tone={STATUS_TONE[status] || 'ink'} size={size} className={className} />
);

/** Rubber-stamp mark that "lands" on the page. */
export const Stamp = ({ children, tone = 'forest', className = '', animate = true }) => {
  const tones = {
    forest: 'border-forest-700/80 text-forest-700/85',
    vermilion: 'border-vermilion-600/80 text-vermilion-600/85',
    brass: 'border-brass-600/80 text-brass-600/85',
    ink: 'border-ink-500/70 text-ink-500/80',
  };
  return (
    <span
      className={`pointer-events-none inline-flex -rotate-[8deg] select-none items-center justify-center rounded-md border-[3px] border-double px-3 py-1 font-mono text-[13px] font-semibold uppercase tracking-[0.18em] mix-blend-multiply ${tones[tone]} ${animate ? 'animate-stamp' : ''} ${className}`}
    >
      {children}
    </span>
  );
};

/** Perforated tear-line, like the edge of a ticket or duty slip. */
export const Perforation = ({ className = '' }) => (
  <div className={`relative h-6 ${className}`} aria-hidden>
    <span className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-paper-100 shadow-[inset_-1px_0_0_rgba(29,29,25,.1)]" />
    <span className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-paper-100 shadow-[inset_1px_0_0_rgba(29,29,25,.1)]" />
    <span className="absolute inset-x-4 top-1/2 border-t-2 border-dashed border-ink-900/15" />
  </div>
);

/** Gazette news ticker. Items are duplicated so the loop is seamless. */
export const Ticker = ({ items = [], className = '' }) => {
  if (!items.length) return null;
  const row = [...items, ...items];
  return (
    <div className={`overflow-hidden ${className}`} aria-label="Live updates">
      <div className="flex w-max animate-ticker gap-10 whitespace-nowrap hover:[animation-play-state:paused]">
        {row.map((item, i) => (
          <span key={i} className="inline-flex items-center gap-3 text-sm" aria-hidden={i >= items.length}>
            <span className="text-brass-400">◆</span>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
};
