import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Building2, Users, UserCheck, MailWarning, UserPlus, PlusCircle, Activity, Clock, RefreshCw } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { greeting, STATUS_META, formatTime, timeAgo } from '../../lib/format';
import { Card, StatCard, Skeleton, Alert, Avatar, EmptyState } from '../../components/ui/Feedback';
import Button from '../../components/ui/Button';

const STATUS_ORDER = ['Working', 'Field Duty', 'On Break', 'Inactive'];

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
    <div className="animate-fade-up space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-700">Control centre</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            {greeting()}, {user?.name?.split(' ')[0] || 'Admin'}
          </h1>
          <p className="mt-1.5 text-slate-500">Here is what is happening across {isSuperAdmin ? 'all offices' : 'your office'} right now.</p>
        </div>
        <div className="flex flex-wrap gap-2">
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
        </div>
      </div>

      <Alert type="error">{error}</Alert>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {!stats ? (
          [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[120px] rounded-2xl" />)
        ) : (
          <>
            <StatCard icon={Building2} label={isSuperAdmin ? 'Offices' : 'Your office'} value={stats.offices} tone="brand" hint={isSuperAdmin && stats.citizens != null ? `${stats.citizens} registered citizens` : undefined} />
            <StatCard icon={Users} label="Officers" value={stats.officers} tone="teal" hint={`${onDuty} on duty now`} />
            <StatCard icon={UserCheck} label="Check-ins today" value={stats.checkInsToday} tone="emerald" />
            <StatCard icon={MailWarning} label="Pending invites" value={stats.pendingInvites} tone="amber" hint="Officers yet to activate" />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="p-6 lg:col-span-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Activity className="h-5 w-5 text-accent-700" />
              <h2 className="text-lg font-bold text-slate-900">Live workforce</h2>
            </div>
            <span className="text-xs font-medium text-slate-500">Auto-refreshes every 30s</span>
          </div>

          {!stats ? (
            <Skeleton className="mt-6 h-4 w-full rounded-full" />
          ) : total === 0 ? (
            <EmptyState icon={Users} title="No officers yet" description="Invite officers to see their live status here." />
          ) : (
            <>
              <div className="mt-6 flex h-4 w-full overflow-hidden rounded-full bg-slate-100" role="img" aria-label="Officer status distribution">
                {STATUS_ORDER.map((s) => {
                  const count = stats.status?.[s] || 0;
                  if (!count) return null;
                  return <div key={s} className={`${STATUS_META[s].dot} h-full transition-all duration-700`} style={{ width: `${(count / total) * 100}%` }} title={`${STATUS_META[s].label}: ${count}`} />;
                })}
              </div>
              <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {STATUS_ORDER.map((s) => {
                  const count = stats.status?.[s] || 0;
                  return (
                    <li key={s} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="flex items-center gap-2">
                        <span className={`h-2.5 w-2.5 rounded-full ${STATUS_META[s].dot}`} />
                        <span className="text-xs font-semibold text-slate-500">{STATUS_META[s].label}</span>
                      </div>
                      <p className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">{count}</p>
                      <p className="text-xs text-slate-500">{Math.round((count / total) * 100)}%</p>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </Card>

        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center gap-2.5">
            <Clock className="h-5 w-5 text-brand-700" />
            <h2 className="text-lg font-bold text-slate-900">Recent check-ins</h2>
          </div>
          {!stats ? (
            <div className="mt-5 space-y-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : !stats.recentCheckIns?.length ? (
            <EmptyState icon={Clock} title="No check-ins yet today" description="Officers' check-ins will appear here as they arrive." />
          ) : (
            <ul className="mt-5 divide-y divide-slate-100">
              {stats.recentCheckIns.map((log) => (
                <li key={log._id} className="flex items-center gap-3 py-3">
                  <Avatar name={log.officerId?.name || '?'} size="h-10 w-10 text-xs" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{log.officerId?.name || 'Removed officer'}</p>
                    <p className="truncate text-xs text-slate-500">
                      {[log.officerId?.designation, log.officerId?.department].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-800 tabular-nums">{formatTime(log.checkInTime)}</p>
                    <p className="text-[11px] text-slate-500">{timeAgo(log.checkInTime)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
};

export default AdminOverview;
