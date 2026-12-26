import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, LogIn, Users, Radio, Star, Search } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import AuthShell from '../../components/layout/AuthShell';
import { Input, PasswordInput } from '../../components/ui/Field';
import { Alert } from '../../components/ui/Feedback';
import Button from '../../components/ui/Button';

const CITIZEN_HIGHLIGHTS = [
  { icon: Search, title: 'Find any office', text: 'Search by name, district, mandal, village or PIN code.' },
  { icon: Radio, title: 'Live availability', text: 'See who is in, on field duty or on break, updated instantly.' },
  { icon: Star, title: 'Pin your favourites', text: 'Keep the offices you visit most one tap away.' },
];

const CitizenLogin = () => {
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
      const { data } = await api.post('/auth/login', { email: email.trim(), password });
      login(data.user, data.token);
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Citizen desk"
      formNo="GC-01"
      title="Citizen sign-in"
      subtitle="Enter your registered email to open the live register."
      icon={Users}
      highlights={CITIZEN_HIGHLIGHTS}
      footer={
        <>
          New to GovConnect?{' '}
          <Link to="/citizen/register" className="font-semibold text-forest-700 underline decoration-crop-400 decoration-2 underline-offset-4 hover:text-forest-900">
            Register as a citizen
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <Alert type="error">{error}</Alert>
        <Input
          label="Email address"
          type="email"
          icon={Mail}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          inputMode="email"
          required
          autoFocus
        />
        <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        <Button type="submit" block size="lg" loading={loading} icon={LogIn}>
          {loading ? 'Verifying…' : 'Sign in'}
        </Button>
      </form>
    </AuthShell>
  );
};

export default CitizenLogin;
