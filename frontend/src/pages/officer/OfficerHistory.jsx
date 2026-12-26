import { useEffect, useState } from 'react';
import { ChevronDown, BookOpenText, RefreshCcw } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatDate, formatDuration, formatTime } from '../../lib/format';
import { Card, Alert, Skeleton, EmptyState } from '../../components/ui/Feedback';
import Button from '../../components/ui/Button';
import { Stamp } from '../../components/ui/Classic';

const COLS = 'md:grid-cols-[56px_1.3fr_1fr_1fr_1fr_0.9fr_24px]';

const Tally = ({ label, value, note }) => (
  <div className="bg-paper-50 px-4 py-5 sm:px-6">
    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-500">{label}</p>
    <p className="mt-2 font-serif text-4xl font-semibold tracking-tight text-ink-900 tabular">{value}</p>
    {note && <p className="mt-1 text-xs text-ink-500">{note}</p>}
  </div>
);

const LogRow = ({ log, index, now }) => {
  const [open, setOpen] = useState(false);
  const inProgress = !log.actualCheckOut;
  const entries = (log.comments || '').split(' | ').filter(Boolean);

  return (
    <li className="border-b border-forest-700/10 last:border-0">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`grid w-full grid-cols-2 items-center gap-x-4 gap-y-2 px-4 py-4 text-left transition hover:bg-paper-200/40 sm:px-5 ${COLS}`}
      >
        <span className="hidden font-mono text-xs text-ink-400 md:block">{String(index).padStart(3, '0')}</span>
        <div className="col-span-2 flex flex-wrap items-center gap-2 md:col-span-1">
          <span className="font-serif text-[17px] font-semibold text-ink-900">{formatDate(log.checkInTime)}</span>
          {inProgress && (
            <span className="rounded-sm border border-forest-200 bg-forest-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-forest-800">On duty</span>
          )}
        </div>
        <div className="font-mono text-sm">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-ink-400 md:hidden">In</span>
          <span className="text-ink-800">{formatTime(log.checkInTime)}</span>
        </div>
        <div className="font-mono text-sm">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-ink-400 md:hidden">Out</span>
          <span className={inProgress ? 'font-semibold text-forest-700' : 'text-ink-800'}>{inProgress ? '— open —' : formatTime(log.actualCheckOut)}</span>
        </div>
        <div className="font-mono text-sm font-semibold text-ink-900">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-ink-400 md:hidden">Hrs</span>
          {formatDuration(log.checkInTime, log.actualCheckOut || now)}
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm text-ink-600">
            <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-ink-400 md:hidden">Dist</span>
            {log.checkInLocation?.distanceMeters !== undefined ? `${log.checkInLocation.distanceMeters} m` : '—'}
          </span>
          {log.autoCheckedOut && (
            <Stamp tone="vermilion" animate={false} className="!px-1.5 !py-0 !text-[10px] !tracking-[0.12em]">
              Auto
            </Stamp>
          )}
        </div>
        <ChevronDown className={`hidden h-4 w-4 text-ink-400 transition md:block ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="animate-fade-in px-4 pb-5 sm:px-5 md:pl-[88px]">
          <p className="label">Remarks</p>
          {entries.length === 0 ? (
            <p className="text-sm italic text-ink-500">No remarks recorded for this day.</p>
          ) : (
            <ol className="border-l-2 border-crop-400/60 pl-4">
              {entries.map((entry, i) => (
                <li key={`${i}-${entry}`} className="py-1 text-sm text-ink-700">
                  {entry}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </li>
  );
};

const OfficerHistory = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [now] = useState(() => Date.now());

  const load = () =>
    api
      .get('/officers/attendance/history', { params: { limit: 60 } })
      .then(({ data: res }) => setData(res))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const retry = () => {
    setError(null);
    setLoading(true);
    load();
  };

  const summary = data?.summary;
  const logs = data?.logs || [];

  return (
    <div className="space-y-8">
      <header className="animate-fade-up border-b-[3px] border-double border-ink-900/20 pb-6">
        <p className="eyebrow">Attendance record</p>
        <h1 className="serif-title mt-2 text-3xl sm:text-5xl">Muster roll</h1>
        <p className="mt-3 text-ink-600">Your last 60 days of duty, as entered in the register.</p>
      </header>

      {error && (
        <Card className="space-y-4 p-6">
          <Alert type="error">{error}</Alert>
          <Button variant="secondary" icon={RefreshCcw} onClick={retry}>
            Try again
          </Button>
        </Card>
      )}

      {loading ? (
        <Skeleton className="h-28 rounded-xl" />
      ) : (
        summary && (
          <Card className="grid grid-cols-2 gap-px overflow-hidden bg-ink-900/10 lg:grid-cols-4">
            <Tally label="Days logged" value={summary.days} />
            <Tally label="Total hours" value={summary.totalHours} />
            <Tally label="Avg hours / day" value={summary.averageHours} />
            <Tally label="Auto sign-outs" value={summary.autoCheckouts} note="Forgot to sign out" />
          </Card>
        )
      )}

      <Card className="overflow-hidden">
        <div className={`hidden gap-4 border-b-2 border-forest-700/25 bg-paper-200/50 px-5 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-600 md:grid ${COLS}`}>
          <span>No.</span>
          <span>Date</span>
          <span>In</span>
          <span>Out</span>
          <span>Hours</span>
          <span>Distance</span>
          <span />
        </div>
        {loading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !logs.length ? (
          <EmptyState icon={BookOpenText} title="The roll is empty" description="Your entries will appear here once you sign in for your first duty." />
        ) : (
          <ul>
            {logs.map((log, i) => (
              <LogRow key={log._id} log={log} index={logs.length - i} now={now} />
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};

export default OfficerHistory;
