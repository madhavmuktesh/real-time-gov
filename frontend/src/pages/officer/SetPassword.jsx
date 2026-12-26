import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { KeyRound, ShieldCheck, CheckCircle2, LinkIcon, MapPinned, Camera, Radio, ArrowRight } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { passwordStrength } from '../../lib/format';
import AuthShell from '../../components/layout/AuthShell';
import { PasswordInput } from '../../components/ui/Field';
import { Alert } from '../../components/ui/Feedback';
import { Stamp } from '../../components/ui/Classic';
import Button from '../../components/ui/Button';

const HIGHLIGHTS = [
  { icon: MapPinned, title: 'Geofenced check-in', text: 'Check in only when you are physically at your office.' },
  { icon: Camera, title: 'Selfie verification', text: 'A quick photo confirms your attendance.' },
  { icon: Radio, title: 'Live duty status', text: 'Let citizens know when you are on field duty or on a break.' },
];

const SetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [employeeId, setEmployeeId] = useState(null);
  const [done, setDone] = useState(false);

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  const mismatch = form.confirm && form.password !== form.confirm;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!passwordStrength(form.password).meetsPolicy) return setError('Password must be at least 8 characters and include letters and numbers.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');

    setLoading(true);
    try {
      const { data } = await api.post('/officers/set-password', { token, password: form.password });
      setEmployeeId(data.employeeId);
      setDone(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const shell = { eyebrow: 'Account activation', accent: 'teal', formNo: 'GC-02A', highlights: HIGHLIGHTS, backTo: '/officer/login' };

  if (!token) {
    return (
      <AuthShell {...shell} title="Invalid setup link" subtitle="This activation link is incomplete" icon={LinkIcon}>
        <div className="space-y-5">
          <Alert type="error" title="No activation token found">
            Open the link exactly as it appears in your invitation email, or ask your administrator to resend the invite.
          </Alert>
          <Button to="/officer/login" variant="secondary" block>
            Go to officer sign in
          </Button>
        </div>
      </AuthShell>
    );
  }

  if (done) {
    return (
      <AuthShell {...shell} title="Account activated" subtitle="Your officer record is now in force." icon={CheckCircle2}>
        <div className="space-y-6">
          <div className="relative rounded-lg border border-ink-900/15 bg-paper-100 ruled">
            <dl className="divide-y divide-ink-900/10 text-sm">
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-500">Employee ID</dt>
                <dd className="font-mono text-lg font-semibold tracking-wide text-ink-900">{employeeId || '—'}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-500">Status</dt>
                <dd className="font-semibold text-forest-700">Active</dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-500">Next step</dt>
                <dd className="text-ink-700">Sign in with this ID</dd>
              </div>
            </dl>
            <Stamp className="absolute -top-3 right-3 bg-paper-50/40">Activated</Stamp>
          </div>
          <Button to="/officer/login" state={{ employeeId }} variant="success" block size="lg" iconRight={ArrowRight}>
            Continue to sign in
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell {...shell} title="Activate your account" subtitle="Choose a strong password to finish setup" icon={KeyRound}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <Alert type="error">{error}</Alert>
        <PasswordInput label="New password" name="password" value={form.password} onChange={set} required showStrength autoComplete="new-password" autoFocus />
        <PasswordInput
          label="Confirm password"
          name="confirm"
          value={form.confirm}
          onChange={set}
          required
          autoComplete="new-password"
          error={mismatch ? 'Passwords do not match.' : undefined}
        />
        <Button type="submit" variant="success" block size="lg" loading={loading} icon={ShieldCheck}>
          {loading ? 'Activating…' : 'Activate my account'}
        </Button>
        <p className="text-center font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500">Link valid 48 hours · Single use</p>
      </form>
    </AuthShell>
  );
};

export default SetPassword;
