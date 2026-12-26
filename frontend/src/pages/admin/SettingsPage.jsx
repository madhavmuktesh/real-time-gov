import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { UserCog, KeyRound, ShieldCheck, Timer, Lock, Fingerprint, Building2, Gauge } from 'lucide-react';
import api from '../../services/api';
import { Card, Avatar, Badge, Skeleton } from '../../components/ui/Feedback';
import ChangePasswordForm from '../../components/shared/ChangePasswordForm';

const POSTURE = [
  { icon: Gauge, title: 'Rate-limited logins', text: '10 failed attempts per 15 minutes per IP, then the endpoint locks.' },
  { icon: Timer, title: '8-hour admin sessions', text: 'Admin tokens expire after 8 hours and are re-verified on every request.' },
  { icon: Lock, title: 'bcrypt password hashing', text: 'Passwords are salted and hashed (cost 12). Nobody can read them.' },
  { icon: Fingerprint, title: 'Role-based scoping', text: 'Office admins can only see and change data for their own office.' },
];

const Row = ({ label, children }) => (
  <div className="flex flex-col gap-1 border-b border-slate-200 py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
    <dt className="text-sm text-slate-500">{label}</dt>
    <dd className="text-sm font-semibold text-slate-900">{children}</dd>
  </div>
);

const SettingsPage = () => {
  const { user, isSuperAdmin } = useOutletContext();
  const [me, setMe] = useState(null);

  useEffect(() => {
    api
      .get('/admin/me')
      .then(({ data }) => setMe(data.user))
      .catch(() => setMe(user));
  }, [user]);

  return (
    <div className="animate-fade-up space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Settings</h1>
        <p className="mt-1.5 text-slate-500">Your account and security.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center gap-2.5">
            <UserCog className="h-5 w-5 text-brand-700" />
            <h2 className="text-lg font-bold text-slate-900">Account</h2>
          </div>
          {!me ? (
            <Skeleton className="mt-5 h-40" />
          ) : (
            <>
              <div className="mt-5 flex items-center gap-4">
                <Avatar name={me.name} size="h-14 w-14 text-base" />
                <div className="min-w-0">
                  <p className="truncate text-lg font-bold text-slate-900">{me.name}</p>
                  <Badge tone={isSuperAdmin ? 'brand' : 'teal'} className="mt-1">
                    {isSuperAdmin ? 'Super Admin' : 'Office Admin'}
                  </Badge>
                </div>
              </div>
              <dl className="mt-5">
                <Row label="Email">{me.email || '—'}</Row>
                <Row label="Access">{isSuperAdmin ? 'All offices' : 'Single office'}</Row>
                {!isSuperAdmin && (
                  <Row label="Office">
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="h-4 w-4 text-slate-500" />
                      {me.officeName || '—'}
                    </span>
                  </Row>
                )}
              </dl>
            </>
          )}
        </Card>

        <Card className="p-6">
          <div className="mb-5 flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-accent-700" />
            <h2 className="text-lg font-bold text-slate-900">Change password</h2>
          </div>
          <ChangePasswordForm endpoint="/admin/password" />
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-emerald-700" />
          <h2 className="text-lg font-bold text-slate-900">Security posture</h2>
        </div>
        <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {POSTURE.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50">
                <Icon className="h-5 w-5 text-emerald-700" />
              </span>
              <div>
                <p className="font-semibold text-slate-900">{title}</p>
                <p className="mt-0.5 text-sm text-slate-500">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
};

export default SettingsPage;
