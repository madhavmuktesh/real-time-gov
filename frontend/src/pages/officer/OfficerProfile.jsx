import { useEffect, useState } from 'react';
import { ShieldCheck, RefreshCcw } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatDate, initials } from '../../lib/format';
import { Card, Alert, StatusBadge, PageLoader } from '../../components/ui/Feedback';
import Button from '../../components/ui/Button';
import ChangePasswordForm from '../../components/shared/ChangePasswordForm';
import { Seal } from '../../components/layout/Brand';

const Field = ({ label, value, mono, wide }) => (
  <div className={`min-w-0 border-b border-dotted border-ink-900/25 pb-2 ${wide ? 'sm:col-span-2' : ''}`}>
    <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-500">{label}</dt>
    <dd className={`mt-1 break-words text-ink-900 ${mono ? 'font-mono text-sm font-semibold' : 'font-semibold'}`}>{value || '—'}</dd>
  </div>
);

const OfficerProfile = () => {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () =>
    api
      .get('/officers/me')
      .then(({ data }) => setProfile(data))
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

  if (loading) return <PageLoader label="Retrieving your identity card…" />;
  if (error)
    return (
      <Card className="mx-auto max-w-lg space-y-4 p-6">
        <Alert type="error">{error}</Alert>
        <Button variant="secondary" icon={RefreshCcw} onClick={retry}>
          Try again
        </Button>
      </Card>
    );

  const office = profile.office || {};
  const place = [office.location?.village, office.location?.mandal, office.location?.district].filter(Boolean).join(', ');

  return (
    <div className="space-y-8">
      <header className="animate-fade-up border-b-[3px] border-double border-ink-900/20 pb-6">
        <p className="eyebrow">Service identity</p>
        <h1 className="serif-title mt-2 text-3xl sm:text-5xl">Identity card</h1>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* The identity card */}
        <article className="relative min-w-0 animate-fade-up overflow-hidden rounded-xl border border-ink-900/15 bg-paper-50 shadow-[0_1px_0_rgba(29,29,25,.06),0_24px_48px_-36px_rgba(29,29,25,.5)]">
          <header className="flex items-center gap-3 bg-forest-800 px-5 py-3 text-paper-100 sm:px-6">
            <Seal size={30} />
            <div className="min-w-0 leading-tight">
              <p className="font-serif text-base font-semibold">GovConnect</p>
              <p className="truncate text-[9px] font-bold uppercase tracking-[0.22em] text-brass-300">Officer identity card</p>
            </div>
            <span className="ml-auto font-mono text-[11px] font-semibold tracking-wider text-paper-100/80">{profile.employeeId}</span>
          </header>

          {/* Seal watermark */}
          <Seal size={300} className="pointer-events-none absolute -bottom-20 -right-16 opacity-[0.06]" />

          <div className="relative grid gap-6 p-5 sm:grid-cols-[132px_1fr] sm:p-6">
            <div className="flex items-start gap-4 sm:block">
              <div className="flex h-[150px] w-[120px] shrink-0 items-center justify-center rounded-sm border border-ink-900/20 bg-paper-200 font-serif text-5xl font-semibold text-forest-800">
                {initials(profile.name)}
              </div>
              <div className="sm:mt-3">
                <StatusBadge status={profile.currentStatus} />
              </div>
            </div>
            <div className="min-w-0">
              <h2 className="serif-title break-words text-3xl">{profile.name}</h2>
              <p className="mt-1 font-serif text-lg italic text-ink-600">{profile.designation}</p>
              <dl className="mt-6 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                <Field label="Employee ID" value={profile.employeeId} mono />
                <Field label="Department" value={profile.department} />
                <Field label="Email" value={profile.email} wide />
                <Field label="Posted at" value={office.officeName} wide />
                <Field label="Office address" value={office.contact?.officeAddress || place} wide />
                <Field label="Working hours" value={office.timings?.workingHours} mono />
                <Field label="Lunch break" value={office.timings?.lunchBreakTiming} mono />
              </dl>
            </div>
          </div>

          <footer className="relative flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-ink-900/20 px-5 py-3 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500 sm:px-6">
            <span>Issued {formatDate(profile.createdAt)}</span>
            <span>Valid while in service</span>
          </footer>
        </article>

        <Card className="p-5 sm:p-6">
          <p className="eyebrow">Credentials</p>
          <h2 className="serif-title mt-1 flex items-center gap-2 text-xl">
            <ShieldCheck className="h-5 w-5 text-forest-700" /> Security
          </h2>
          <p className="mb-5 mt-1 text-sm text-ink-600">Use a strong password you don&apos;t use anywhere else.</p>
          <ChangePasswordForm endpoint="/officers/password" />
        </Card>
      </div>
    </div>
  );
};

export default OfficerProfile;
