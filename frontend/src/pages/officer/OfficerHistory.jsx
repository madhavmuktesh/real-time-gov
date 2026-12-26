import { useEffect, useState } from 'react';
import { CalendarDays, Clock3, Gauge, TimerOff, ChevronDown, MapPin, History as HistoryIcon, RefreshCcw } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatDate, formatDuration, formatTime } from '../../lib/format';
import { Card, Alert, Skeleton, StatCard, Badge, EmptyState } from '../../components/ui/Feedback';
import Button from '../../components/ui/Button';

const LogRow = ({ log, now }) => {
  const [open, setOpen] = useState(false);
  const inProgress = !log.actualCheckOut;
  const entries = (log.comments || '').split(' | ').filter(Boolean);

  return (
    <li className="border-b border-white/[0.06] last:border-0">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="grid w-full grid-cols-2 items-center gap-x-4 gap-y-2 px-5 py-4 text-left transition hover:bg-white/[0.03] md:grid-cols-[1.3fr_1fr_1fr_1fr_1fr_24px]"
      >
        <div className="col-span-2 flex items-center gap-2 md:col-span-1">
          <span className="font-semibold text-white">{formatDate(log.checkInTime)}</span>
          {log.autoCheckedOut && <Badge tone="amber">Auto</Badge>}
          {inProgress && <Badge tone="emerald">Live</Badge>}
        </div>
        <div className="text-sm">
          <span className="text-slate-500 md:hidden">In </span>
          <span className="text-slate-200">{formatTime(log.checkInTime)}</span>
        </div>
        <div className="text-sm">
          <span className="text-slate-500 md:hidden">Out </span>
          <span className={inProgress ? 'font-semibold text-emerald-300' : 'text-slate-200'}>{inProgress ? 'In progress' : formatTime(log.actualCheckOut)}</span>
        </div>
        <div className="text-sm font-semibold text-white tabular-nums">{formatDuration(log.checkInTime, log.actualCheckOut || now)}</div>
        <div className="flex items-center gap-1.5 text-sm text-slate-400">
          <MapPin className="h-3.5 w-3.5" />
          {log.checkInLocation?.distanceMeters !== undefined ? `${log.checkInLocation.distanceMeters} m` : '—'}
        </div>
        <ChevronDown className={`hidden h-4 w-4 text-slate-500 transition md:block ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ol className="animate-fade-in space-y-2 px-5 pb-5">
          {entries.length === 0 && <li className="text-sm text-slate-500">No notes for this day.</li>}
          {entries.map((entry, i) => (
            <li key={`${i}-${entry}`} className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-sm text-slate-300">
              {entry}
            </li>
          ))}
        </ol>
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

  return (
    <div className="space-y-8">
      <header className="animate-fade-up">
        <h1 className="text-3xl font-extrabold tracking-tight text-white">Attendance history</h1>
        <p className="mt-2 text-slate-400">Your last 60 shifts at a glance.</p>
      </header>

      {error && (
        <Card className="space-y-4 p-6">
          <Alert type="error">{error}</Alert>
          <Button variant="secondary" icon={RefreshCcw} onClick={retry}>
            Try again
          </Button>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {loading
          ? [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)
          : summary && (
              <>
                <StatCard icon={CalendarDays} label="Days logged" value={summary.days} tone="brand" />
                <StatCard icon={Clock3} label="Total hours" value={summary.totalHours} tone="teal" />
                <StatCard icon={Gauge} label="Avg hours / day" value={summary.averageHours} tone="emerald" />
                <StatCard icon={TimerOff} label="Auto check-outs" value={summary.autoCheckouts} tone="amber" hint="Forgot to check out" />
              </>
            )}
      </div>

      <Card className="overflow-hidden">
        <div className="hidden grid-cols-[1.3fr_1fr_1fr_1fr_1fr_24px] gap-4 border-b border-white/[0.06] px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 md:grid">
          <span>Date</span>
          <span>Check-in</span>
          <span>Check-out</span>
          <span>Duration</span>
          <span>Distance</span>
          <span />
        </div>
        {loading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !data?.logs?.length ? (
          <EmptyState icon={HistoryIcon} title="No shifts yet" description="Your check-ins will appear here once you start your first shift." />
        ) : (
          <ul>
            {data.logs.map((log) => (
              <LogRow key={log._id} log={log} now={now} />
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};

export default OfficerHistory;
