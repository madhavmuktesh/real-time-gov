// Signature "Civic Register" pieces: status board text, official marks,
// perforated divider and a facts strip. All static — no decorative motion.
import { statusMeta } from '../../lib/format';

const BOARD_TONES = {
  crop: 'text-crop-300',
  brass: 'text-brass-300',
  steel: 'text-steel-200',
  ink: 'text-ink-400',
  paper: 'text-paper-100',
};

/** Railway-board style text: each character on its own dark tile. */
export const FlapText = ({ text = '', length, tone = 'paper', size = 'sm', className = '' }) => {
  const chars = (length ? text.toUpperCase().padEnd(length, ' ').slice(0, length) : text.toUpperCase()).split('');
  const cell = size === 'lg' ? 'h-11 w-8 text-2xl sm:h-14 sm:w-10 sm:text-3xl' : size === 'md' ? 'h-8 w-6 text-base' : 'h-6 w-[18px] text-[13px]';
  return (
    <span className={`inline-flex gap-[2px] ${className}`} role="text" aria-label={text}>
      {chars.map((ch, i) => (
        <span
          key={i}
          aria-hidden
          className={`relative inline-flex items-center justify-center rounded-[3px] bg-forest-950 font-mono font-semibold shadow-[inset_0_-1px_0_rgba(255,255,255,.06)] ${cell} ${BOARD_TONES[tone]}`}
        >
          {ch === ' ' ? ' ' : ch}
          <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/40" />
        </span>
      ))}
    </span>
  );
};

const STATUS_TONE = { Working: 'crop', 'Field Duty': 'brass', 'On Break': 'steel', Inactive: 'ink' };

/** An officer's status on the board, e.g. AVAILABLE / FIELD DUTY. */
export const FlapStatus = ({ status, size = 'sm', className = '' }) => (
  <FlapText text={statusMeta(status).board} length={10} tone={STATUS_TONE[status] || 'ink'} size={size} className={className} />
);

/** Official status mark (upright, double-ruled border). `animate` is accepted for compatibility and ignored. */
// eslint-disable-next-line no-unused-vars
export const Stamp = ({ children, tone = 'forest', className = '', animate }) => {
  const tones = {
    forest: 'border-forest-700/80 text-forest-800',
    vermilion: 'border-vermilion-600/80 text-vermilion-700',
    brass: 'border-brass-600/80 text-brass-700',
    ink: 'border-ink-500/70 text-ink-600',
  };
  return (
    <span
      className={`pointer-events-none inline-flex select-none items-center justify-center rounded-md border-[3px] border-double px-3 py-1 font-mono text-[12px] font-semibold uppercase tracking-[0.16em] ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

/** Perforated tear-line, like the edge of a duty slip. */
export const Perforation = ({ className = '' }) => (
  <div className={`relative h-6 ${className}`} aria-hidden>
    <span className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-paper-100 shadow-[inset_-1px_0_0_rgba(29,29,25,.1)]" />
    <span className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-paper-100 shadow-[inset_1px_0_0_rgba(29,29,25,.1)]" />
    <span className="absolute inset-x-4 top-1/2 border-t-2 border-dashed border-ink-900/15" />
  </div>
);

/** Static facts strip (formerly a scrolling ticker): items wrap onto new lines on small screens. */
export const Ticker = ({ items = [], className = '' }) => {
  if (!items.length) return null;
  return (
    <ul className={`flex min-w-0 flex-wrap items-center gap-x-6 gap-y-1 text-sm ${className}`} aria-label="Latest figures">
      {items.map((item, i) => (
        <li key={i} className="inline-flex items-center gap-2.5">
          <span className="text-[9px] text-brass-400" aria-hidden>
            ◆
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
};
