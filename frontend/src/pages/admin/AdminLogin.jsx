import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Mail, ShieldAlert, LockKeyhole, Building2, ClipboardCheck, UsersRound } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import AuthShell from '../../components/layout/AuthShell';
import { Input, PasswordInput } from '../../components/ui/Field';
import { Alert } from '../../components/ui/Feedback';
import Button from '../../components/ui/Button';

const HIGHLIGHTS = [
  { icon: Building2, title: 'Manage infrastructure', text: 'Create and maintain offices with geofenced locations.' },
  { icon: UsersRound, title: 'Provision officers', text: 'Invite staff securely with one-time activation links.' },
  { icon: ClipboardCheck, title: 'Audit attendance', text: 'Review daily check-ins, selfies and shift records.' },
];

const AdminLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { data } = await api.post('/admin/login', { email: email.trim(), password });
      login(data.user, data.token);
      navigate(location.state?.from || '/admin', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Admin console"
      title="Restricted access"
      subtitle="Authorized administrators only"
      icon={ShieldAlert}
      accent="rose"
      highlights={HIGHLIGHTS}
      footer={<span className="text-xs text-slate-500">All sign-in attempts are rate limited and monitored.</span>}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <Alert type="error">{error}</Alert>
        <Input
          label="Admin email"
          type="email"
          icon={Mail}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@gov.in"
          autoComplete="username"
          inputMode="email"
          required
          autoFocus
        />
        <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" icon={LockKeyhole} />
        <Button type="submit" block size="lg" loading={loading} icon={LockKeyhole}>
          {loading ? 'Authorizing…' : 'Authorize access'}
        </Button>
      </form>
    </AuthShell>
  );
};

export default AdminLogin;
