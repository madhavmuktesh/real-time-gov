import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { UserPlus, PlusCircle, Activity, RefreshCw, Users, Flag } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { greeting, STATUS_META, formatTime, timeAgo } from '../../lib/format';
import { Skeleton, Alert, EmptyState } from '../../components/ui/Feedback';
import { FlapText } from '../../components/ui/Classic';
import Button from '../../components/ui/Button';
import { Masthead, LedgerCard } from './Ledger';

const STATUS_ORDER = ['Working', 'Field Duty', 'On Break', 'Inactive'];

const Tally = ({ label, value, note }) => (
  <div className="px-5 py-5 sm:px-6">
    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-ink-500">{label}</p>
    <p className="mt-2 font-serif text-5xl font-semibold leading-none tracking-tight text-ink-900 tabular">{value ?? '—'}</p>
    {note && <p className="mt-2 font-serif text-sm italic text-ink-500">{note}</p>}
  </div>
);

const AdminOverview = () => {
  const { isSuperAdmin, user } = useOutletContext();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const { data } = await api.get('/admin/stats');
      setStats(data);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard.'));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const fetchStats = () =>
      api
        .get('/admin/stats')
        .then(({ data }) => {
          if (!active) return;
          setStats(data);
          setError(null);
        })
        .catch((err) => active && setError(getErrorMessage(err, 'Failed to load dashboard.')));
    fetchStats();
    const timer = setInterval(fetchStats, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const total = stats ? STATUS_ORDER.reduce((sum, s) => sum + (stats.status?.[s] || 0), 0) : 0;
  const onDuty = stats ? (stats.status?.Working || 0) + (stats.status?.['Field Duty'] || 0) + (stats.status?.['On Break'] || 0) : 0;

  return (
    <div className="space-y-8">
      <Masthead
        eyebrow="Control register"
        title={`${greeting()}, ${user?.name?.split(' ')[0] || 'Administrator'}`}
        subtitle={`The state of ${isSuperAdmin ? 'every office in the register' : 'your office'}, as of this moment.`}
        actions={
          <>
            <Button variant="ghost" size="sm" icon={RefreshCw} onClick={load} loading={refreshing}>
              Refresh
            </Button>
            <Button variant="secondary" icon={UserPlus} to="/admin/officers?invite=1">
              Invite officer
            </Button>
            {isSuperAdmin && (
              <Button icon={PlusCircle} to="/admin/offices?new=1">
                Add office
              </Button>
            )}
          </>
        }
      />

      <Alert type="error">{error}</Alert>

      {stats?.openReports > 0 && (
        <Link
          to="/admin/reports"
          className="flex items-center justify-between gap-3 rounded-xl border border-brass-300 bg-brass-50 px-4 py-3 text-sm text-brass-900 hover:bg-brass-100"
        >
          <span className="inline-flex items-center gap-2">
            <Flag className="h-4 w-4 shrink-0" aria-hidden />
            <span>
              <strong>{stats.openReports}</strong> citizen report{stats.openReports === 1 ? '' : 's'} of officers not at their desk, waiting for review
            </span>
          </span>
          <span className="shrink-0 font-semibold">Review →</span>
        </Link>
      )}

      {/* Ledger tallies */}
      <section className="overflow-hidden rounded-xl border border-ink-900/12 bg-paper-50 shadow-card" aria-label="Totals">
        {!stats ? (
          <div className="grid grid-cols-2 gap-px lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="p-5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="mt-3 h-10 w-16" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 divide-ink-900/10 lg:grid-cols-4 lg:divide-x [&>*:nth-child(odd)]:border-r [&>*:nth-child(odd)]:border-ink-900/10 lg:[&>*:nth-child(odd)]:border-r-0 [&>*:nth-child(-n+2)]:border-b [&>*:nth-child(-n+2)]:border-ink-900/10 lg:[&>*:nth-child(-n+2)]:border-b-0">
            <Tally label={isSuperAdmin ? 'Offices' : 'Your office'} value={stats.offices} note={isSuperAdmin && stats.citizens != null ? `${stats.citizens} citizens enrolled` : undefined} />
            <Tally label="Officers" value={stats.officers} note={`${onDuty} on duty now`} />
            <Tally label="Arrivals today" value={stats.checkInsToday} note="geofenced check-ins" />
            <Tally label="Pending invites" value={stats.pendingInvites} note="yet to activate" />
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <LedgerCard title="Live workforce" icon={Activity} className="lg:col-span-3" aside={<span className="font-mono text-[11px] text-ink-500">REFRESH · 30S</span>}>
          {!stats ? (
            <Skeleton className="h-6 w-full" />
          ) : total === 0 ? (
            <EmptyState icon={Users} title="No officers yet" description="Invite officers to see their live status here." />
          ) : (
            <>
              <div className="flex h-7 w-full overflow-hidden rounded-[4px] border border-ink-900/15 bg-paper-200" role="img" aria-label="Officer status distribution">
                {STATUS_ORDER.map((s) => {
                  const count = stats.status?.[s] || 0;
                  if (!count) return null;
                  return (
                    <div
                      key={s}
                      className={`${STATUS_META[s].dot} h-full border-r border-paper-50/70 last:border-r-0`}
                      style={{ width: `${(count / total) * 100}%` }}
                      title={`${STATUS_META[s].label}: ${count}`}
                    />
                  );
                })}
              </div>
              <table className="mt-5 w-full text-sm">
                <tbody className="divide-y divide-ink-900/10">
                  {STATUS_ORDER.map((s) => {
                    const count = stats.status?.[s] || 0;
                    return (
                      <tr key={s}>
                        <td className="py-2.5">
                          <span className="flex items-center gap-2.5">
                            <span className={`h-3 w-3 rounded-[2px] ${STATUS_META[s].dot}`} />
                            <span className="font-serif text-[15px] text-ink-800">{STATUS_META[s].label}</span>
                          </span>
                        </td>
                        <td className="py-2.5 text-right font-mono text-ink-900 tabular">{String(count).padStart(2, '0')}</td>
                        <td className="w-20 py-2.5 text-right font-mono text-ink-500 tabular">{Math.round((count / total) * 100)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </>
          )}
        </LedgerCard>

        {/* Arrivals board */}
        <section className="overflow-hidden rounded-xl bg-forest-950 text-paper-100 shadow-card lg:col-span-2" aria-label="Today's arrivals">
          <div className="flex items-center justify-between border-b border-paper-100/10 px-5 py-3">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.2em] text-brass-300">Today&apos;s arrivals</h2>
            <span className="flex items-center gap-1.5 font-mono text-[11px] text-crop-300">
              <span className="h-1.5 w-1.5 rounded-full bg-crop-400" /> LIVE
            </span>
          </div>
          {!stats ? (
            <div className="space-y-2 p-5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-10 rounded bg-paper-100/5" />
              ))}
            </div>
          ) : !stats.recentCheckIns?.length ? (
            <div className="px-5 py-10 text-center">
              <FlapText text="NO ARRIVALS" tone="ink" />
              <p className="mt-3 font-serif text-sm italic text-paper-100/50">Check-ins will appear here as officers arrive.</p>
            </div>
          ) : (
            <ul className="divide-y divide-paper-100/[0.07]">
              {stats.recentCheckIns.map((log) => (
                <li key={log._id} className="flex items-center gap-3 px-5 py-3">
                  <span className="w-14 shrink-0 font-mono text-sm font-semibold text-brass-300 tabular">{formatTime(log.checkInTime)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-[13px] font-semibold uppercase tracking-wide text-paper-50">{log.officerId?.name || 'Removed officer'}</p>
                    <p className="truncate text-[11px] uppercase tracking-wider text-paper-100/45">
                      {[log.officerId?.designation, log.officerId?.department].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-paper-100/40">{timeAgo(log.checkInTime)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default AdminOverview;
