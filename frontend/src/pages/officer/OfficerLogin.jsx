import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { IdCard, LogIn, BadgeCheck, MapPinned, Camera, Radio, MailCheck } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import AuthShell from '../../components/layout/AuthShell';
import { Input, PasswordInput } from '../../components/ui/Field';
import { Alert } from '../../components/ui/Feedback';
import Button from '../../components/ui/Button';

const HIGHLIGHTS = [
  { icon: MapPinned, title: 'Geofenced check-in', text: 'Check in only when you are physically at your office.' },
  { icon: Camera, title: 'Selfie verification', text: 'A quick photo confirms your attendance.' },
  { icon: Radio, title: 'Live duty status', text: 'Let citizens know when you are on field duty or on a break.' },
];

const OfficerLogin = () => {
  const location = useLocation();
  // Pre-filled when arriving from the account activation screen
  const [employeeId, setEmployeeId] = useState(() => location.state?.employeeId || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { data } = await api.post('/officers/login', { employeeId: employeeId.trim(), password });
      login(data.user, data.token);
      navigate(location.state?.from || '/officer', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Officer desk"
      formNo="GC-02"
      title="Officer sign-in"
      subtitle="For serving government employees only."
      icon={BadgeCheck}
      accent="teal"
      highlights={HIGHLIGHTS}
      footer={
        <span className="inline-flex items-start gap-2 text-left">
          <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-crop-700" />
          <span>First time here? Use the activation link in the invitation email from your administrator to set your password.</span>
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <Alert type="error">{error}</Alert>
        <Input
          label="Employee ID"
          icon={IdCard}
          value={employeeId}
          onChange={(e) => setEmployeeId(e.target.value)}
          placeholder="e.g. AP-REV-405"
          autoComplete="username"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={50}
          required
          autoFocus={!location.state?.employeeId}
        />
        <PasswordInput
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
          autoFocus={Boolean(location.state?.employeeId)}
        />
        <Button type="submit" variant="success" block size="lg" loading={loading} icon={LogIn}>
          {loading ? 'Verifying…' : 'Sign in to duty desk'}
        </Button>
      </form>
    </AuthShell>
  );
};

export default OfficerLogin;
