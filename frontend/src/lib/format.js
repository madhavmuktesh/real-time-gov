export const STATUS_META = {
  Working: { label: 'Available', board: 'AVAILABLE', dot: 'bg-crop-500', text: 'text-forest-700', chip: 'bg-forest-50 border-forest-200 text-forest-800', live: true },
  'Field Duty': { label: 'Field Duty', board: 'FIELD DUTY', dot: 'bg-brass-400', text: 'text-brass-700', chip: 'bg-brass-50 border-brass-200 text-brass-800', live: true },
  'On Break': { label: 'On Break', board: 'ON BREAK', dot: 'bg-steel-400', text: 'text-steel-700', chip: 'bg-steel-50 border-steel-200 text-steel-700', live: true },
  Inactive: { label: 'Off Duty', board: 'OFF DUTY', dot: 'bg-ink-400', text: 'text-ink-500', chip: 'bg-ink-100 border-ink-200 text-ink-600', live: false },
};

export const statusMeta = (status) => STATUS_META[status] || STATUS_META.Inactive;

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

export const timeAgo = (date) => {
  if (!date) return '';
  const seconds = Math.round((new Date(date).getTime() - Date.now()) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 45) return 'just now';
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), 'hour');
  return rtf.format(Math.round(seconds / 86400), 'day');
};

export const formatTime = (date) =>
  date ? new Date(date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—';

export const formatDate = (date) =>
  date ? new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export const formatDateTime = (date) => (date ? `${formatDate(date)}, ${formatTime(date)}` : '—');

/** "3h 25m" between two dates (or until now). */
export const formatDuration = (from, to = Date.now()) => {
  if (!from) return '—';
  const minutes = Math.max(0, Math.floor((new Date(to) - new Date(from)) / 60000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
};

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || '?';

/** Value for an <input type="datetime-local"> in the user's local timezone. */
export const toLocalInputValue = (date) => {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

/** Password strength 0–4 with a label, for live feedback on signup forms. */
export const passwordStrength = (pw = '') => {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  // Matches the server policy: 8+ chars with at least one letter and one number
  const meetsPolicy = pw.length >= 8 && /[A-Za-z]/.test(pw) && /\d/.test(pw);
  const finalScore = meetsPolicy ? Math.max(score, 1) : 0;
  return { score: finalScore, label: ['Too weak', 'Weak', 'Fair', 'Strong', 'Excellent'][finalScore], meetsPolicy };
};
