import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { KeyRound, ShieldCheck, CheckCircle2, LinkIcon, MapPinned, Camera, Radio, ArrowRight } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { passwordStrength } from '../../lib/format';
import AuthShell from '../../components/layout/AuthShell';
import { PasswordInput } from '../../components/ui/Field';
import { Alert } from '../../components/ui/Feedback';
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

  const shell = { eyebrow: 'Account activation', accent: 'teal', highlights: HIGHLIGHTS, backTo: '/officer/login' };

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
      <AuthShell {...shell} title="You're all set!" subtitle="Your officer account is now active" icon={CheckCircle2}>
        <div className="space-y-6 text-center">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <p className="text-sm text-slate-500">Sign in with your Employee ID</p>
            {employeeId && <p className="mt-2 font-mono text-2xl font-semibold tracking-wide text-slate-900">{employeeId}</p>}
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
          {loading ? 'Activating…' : 'Activate account'}
        </Button>
        <p className="text-center text-xs text-slate-500">Activation links expire after 48 hours and work only once.</p>
      </form>
    </AuthShell>
  );
};

export default SetPassword;
