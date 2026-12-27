import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, Flag } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { timeAgo } from '../../lib/format';

const TONES = {
  light: {
    warn: 'border-brass-300 bg-brass-50 text-brass-900',
    link: 'text-ink-500 hover:text-vermilion-700',
    panel: 'border-ink-900/15 bg-paper-50 text-ink-700',
    input: 'border-ink-900/20 bg-white text-ink-900 placeholder:text-ink-400',
    muted: 'text-ink-500',
  },
  dark: {
    warn: 'border-brass-300/40 bg-brass-400/10 text-brass-100',
    link: 'text-paper-100/55 hover:text-brass-200',
    panel: 'border-paper-100/15 bg-forest-900/60 text-paper-100/80',
    input: 'border-paper-100/20 bg-forest-950 text-paper-50 placeholder:text-paper-100/35',
    muted: 'text-paper-100/55',
  },
};

/** Shown under an "Available" officer whom citizens at the office could not find. */
export const ReportWarning = ({ reports, tone = 'light', className = '' }) => {
  if (!reports?.count) return null;
  return (
    <p className={`mt-2 flex items-start gap-1.5 rounded-md border px-2.5 py-1.5 text-xs leading-snug ${TONES[tone].warn} ${className}`} role="status">
      <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>
        {reports.count === 1 ? 'A citizen at the office' : `${reports.count} citizens at the office`} reported this officer is not at the desk · {timeAgo(reports.lastAt)}
      </span>
    </p>
  );
};

const getPosition = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Your browser cannot share its location.'));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
      (err) =>
        reject(new Error(err.code === err.PERMISSION_DENIED ? 'Allow location access so we can confirm you are at the office.' : 'Could not get your location. Please try again.')),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  });

/**
 * "Not at desk?" — lets a citizen standing at the office flag an officer who is
 * shown as Available but is not there. Their location is verified by the server.
 */
export const ReportAbsence = ({ officer, tone = 'light', className = '' }) => {
  const { user } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [state, setState] = useState({ status: 'idle', message: '' }); // idle | sending | done | error
  const t = TONES[tone];

  if (officer.currentStatus !== 'Working') return null;

  if (state.status === 'done') {
    return <p className={`mt-2 text-xs ${t.muted} ${className}`}>{state.message}</p>;
  }

  if (user?.role !== 'citizen') {
    return (
      <Link to="/citizen/login" state={{ from: location.pathname }} className={`mt-1.5 inline-flex items-center gap-1 text-xs font-semibold ${t.link} ${className}`}>
        <Flag className="h-3 w-3" aria-hidden /> Not at desk? Sign in to report
      </Link>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={`mt-1.5 inline-flex items-center gap-1 text-xs font-semibold ${t.link} ${className}`}>
        <Flag className="h-3 w-3" aria-hidden /> Not at desk?
      </button>
    );
  }

  const send = async () => {
    setState({ status: 'sending', message: '' });
    try {
      const here = await getPosition();
      const { data } = await api.post('/auth/reports', { officerId: officer._id, ...here, note: note.trim() });
      setState({ status: 'done', message: data.message });
    } catch (err) {
      setState({ status: 'error', message: getErrorMessage(err) });
    }
  };

  const firstName = officer.name.replace(/^(Dr|Mr|Mrs|Ms|Shri|Smt)\.?\s+/i, '').split(' ')[0];

  return (
    <div className={`mt-2 rounded-md border p-3 text-sm ${t.panel} ${className}`}>
      <p>
        Are you at the office and {firstName} is not at the desk? We will check your location to confirm you are there.
      </p>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value.slice(0, 280))}
        rows={2}
        placeholder="What did you see? (optional)"
        aria-label="Note"
        className={`mt-2 w-full rounded-md border px-2.5 py-2 text-sm outline-none focus:ring-2 focus:ring-forest-600/30 ${t.input}`}
      />
      {state.status === 'error' && <p className="mt-1.5 text-xs font-semibold text-vermilion-600">{state.message}</p>}
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={send}
          disabled={state.status === 'sending'}
          className="inline-flex h-9 items-center rounded-md bg-vermilion-600 px-3 text-sm font-semibold text-paper-50 hover:bg-vermilion-700 disabled:opacity-60"
        >
          {state.status === 'sending' ? 'Checking location…' : 'Send report'}
        </button>
        <button type="button" onClick={() => setOpen(false)} className={`h-9 px-2 text-sm font-semibold ${t.muted}`}>
          Cancel
        </button>
      </div>
    </div>
  );
};
