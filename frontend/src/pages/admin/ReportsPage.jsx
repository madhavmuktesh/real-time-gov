import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Check, Flag, MapPin, X } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatDateTime, timeAgo } from '../../lib/format';
import { Card, Alert, Skeleton, EmptyState, StatusBadge } from '../../components/ui/Feedback';
import { useToast } from '../../components/ui/Toast';
import { Masthead } from './Ledger';
import Button from '../../components/ui/Button';

const TABS = [
  { key: 'open', label: 'To review' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'dismissed', label: 'Dismissed' },
  { key: 'all', label: 'All' },
];

const STATE_CHIP = {
  open: 'border-brass-300 bg-brass-50 text-brass-800',
  confirmed: 'border-vermilion-200 bg-vermilion-50 text-vermilion-700',
  dismissed: 'border-ink-200 bg-ink-100 text-ink-600',
};

const ReportCard = ({ report, onReviewed }) => {
  const toast = useToast();
  const [reviewNote, setReviewNote] = useState('');
  const [busy, setBusy] = useState(null);

  const review = async (state) => {
    setBusy(state);
    try {
      const { data } = await api.put(`/admin/reports/${report._id}`, { state, reviewNote: reviewNote.trim() });
      toast.success(data.message);
      onReviewed();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setBusy(null);
    }
  };

  const officer = report.officer;
  return (
    <Card className="p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="font-serif text-lg font-semibold text-ink-900">{officer?.name || 'Removed officer'}</p>
          <p className="text-sm text-ink-500">
            {[officer?.designation, officer?.employeeId, report.office?.officeName].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {officer && <StatusBadge status={officer.currentStatus} />}
          <span className={`rounded-md border px-2 py-1 text-[11px] font-bold uppercase tracking-[0.08em] ${STATE_CHIP[report.state]}`}>{report.state}</span>
        </div>
      </div>

      <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-400">Reported</dt>
          <dd className="text-ink-800" title={formatDateTime(report.createdAt)}>
            {timeAgo(report.createdAt)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-400">By</dt>
          <dd className="text-ink-800">{report.citizen?.name || 'Citizen'}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-400">Citizen location</dt>
          <dd className="inline-flex items-center gap-1 text-ink-800">
            <MapPin className="h-3.5 w-3.5 text-forest-600" aria-hidden /> {report.distanceMeters} m from office
          </dd>
        </div>
      </dl>

      {report.note && <p className="mt-3 rounded-md bg-paper-100 px-3 py-2 font-serif italic text-ink-700">“{report.note}”</p>}

      {report.state === 'open' ? (
        <div className="mt-4 flex flex-col gap-2 border-t border-ink-900/10 pt-4 sm:flex-row sm:items-center">
          <input
            value={reviewNote}
            onChange={(e) => setReviewNote(e.target.value.slice(0, 280))}
            placeholder="Note for the record (optional)"
            aria-label="Review note"
            className="h-10 flex-1 rounded-lg border border-ink-900/20 bg-white px-3 text-sm outline-none focus:border-forest-600 focus:ring-2 focus:ring-forest-600/20"
          />
          <div className="flex gap-2">
            <Button variant="solidDanger" size="sm" className="h-10" icon={Check} loading={busy === 'confirmed'} disabled={Boolean(busy)} onClick={() => review('confirmed')}>
              Confirm absence
            </Button>
            <Button variant="secondary" size="sm" className="h-10" icon={X} loading={busy === 'dismissed'} disabled={Boolean(busy)} onClick={() => review('dismissed')}>
              Dismiss
            </Button>
          </div>
        </div>
      ) : (
        <p className="mt-4 border-t border-ink-900/10 pt-3 text-sm text-ink-500">
          {report.state === 'confirmed' ? 'Confirmed' : 'Dismissed'} by {report.reviewedBy?.name || 'an administrator'} {timeAgo(report.reviewedAt)}
          {report.reviewNote && <span className="text-ink-700"> — “{report.reviewNote}”</span>}
        </p>
      )}
    </Card>
  );
};

const ReportsPage = () => {
  const { isSuperAdmin } = useOutletContext();
  const [tab, setTab] = useState('open');
  const [reports, setReports] = useState(null);
  const [error, setError] = useState(null);
  const [version, setVersion] = useState(0);

  const switchTab = (key) => {
    if (key === tab) return;
    setReports(null); // show skeletons while the new tab loads
    setTab(key);
  };

  useEffect(() => {
    let active = true;
    api
      .get('/admin/reports', { params: { state: tab } })
      .then(({ data }) => {
        if (!active) return;
        setReports(data.reports || []);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load reports.'));
        setReports([]);
      });
    return () => {
      active = false;
    };
  }, [tab, version]);

  return (
    <div className="space-y-6">
      <Masthead
        eyebrow="Accountability"
        title="Citizen reports"
        subtitle={`Citizens standing at ${isSuperAdmin ? 'an office' : 'your office'} reported an officer shown as Available was not at the desk. Their location was verified.`}
      />

      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => switchTab(t.key)}
            className={`h-10 rounded-lg px-4 text-sm font-semibold ${tab === t.key ? 'bg-forest-700 text-paper-50' : 'border border-ink-900/15 bg-paper-50 text-ink-700 hover:bg-white'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Alert type="error">{error}</Alert>

      {!reports ? (
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-44 w-full rounded-xl" />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <Card>
          <EmptyState
            icon={Flag}
            title={tab === 'open' ? 'Nothing to review' : 'No reports here'}
            description={tab === 'open' ? 'When a citizen at the office cannot find an officer shown as Available, the report appears here.' : undefined}
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {reports.map((r) => (
            <ReportCard key={r._id} report={r} onReviewed={() => setVersion((n) => n + 1)} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ReportsPage;
