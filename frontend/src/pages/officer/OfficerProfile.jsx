import { useEffect, useState } from 'react';
import { IdCard, Mail, Layers, Building2, MapPin, Clock, Coffee, CalendarDays, ShieldCheck, RefreshCcw } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatDate } from '../../lib/format';
import { Card, Alert, Avatar, StatusBadge, PageLoader } from '../../components/ui/Feedback';
import Button from '../../components/ui/Button';
import ChangePasswordForm from '../../components/shared/ChangePasswordForm';

const Detail = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-ink-800">
      <Icon className="h-4 w-4 text-brand-300" />
    </span>
    <div className="min-w-0">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-0.5 break-words font-semibold text-white">{value || '—'}</p>
    </div>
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

  if (loading) return <PageLoader label="Loading profile…" />;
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
    <div className="space-y-6">
      <Card className="relative animate-fade-up overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-brand-gradient opacity-25" />
        <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <Avatar name={profile.name} size="h-20 w-20 text-2xl" status={profile.currentStatus} />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{profile.name}</h1>
            <p className="mt-1 text-slate-300">{profile.designation}</p>
          </div>
          <StatusBadge status={profile.currentStatus} />
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <Card className="p-6">
          <h2 className="mb-5 font-bold text-white">Official details</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Detail icon={IdCard} label="Employee ID" value={profile.employeeId} />
            <Detail icon={Mail} label="Email" value={profile.email} />
            <Detail icon={Layers} label="Department" value={profile.department} />
            <Detail icon={Building2} label="Office" value={office.officeName} />
            <Detail icon={MapPin} label="Office address" value={[office.contact?.officeAddress, place].filter(Boolean).join(' · ')} />
            <Detail icon={Clock} label="Working hours" value={office.timings?.workingHours} />
            <Detail icon={Coffee} label="Lunch break" value={office.timings?.lunchBreakTiming} />
            <Detail icon={CalendarDays} label="Member since" value={formatDate(profile.createdAt)} />
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-bold text-white">
            <ShieldCheck className="h-5 w-5 text-emerald-400" /> Security
          </h2>
          <p className="mb-5 mt-1 text-sm text-slate-400">Use a strong password you don&apos;t use anywhere else.</p>
          <ChangePasswordForm endpoint="/officers/password" />
        </Card>
      </div>
    </div>
  );
};

export default OfficerProfile;
