import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, User, UserPlus, Search, Radio, Star } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { passwordStrength } from '../../lib/format';
import AuthShell from '../../components/layout/AuthShell';
import { Input, PasswordInput } from '../../components/ui/Field';
import { Alert } from '../../components/ui/Feedback';
import Button from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';

const HIGHLIGHTS = [
  { icon: Search, title: 'Find any office', text: 'Search by name, district, mandal, village or PIN code.' },
  { icon: Radio, title: 'Live availability', text: 'See who is in, on field duty or on break, updated instantly.' },
  { icon: Star, title: 'Pin your favourites', text: 'Keep the offices you visit most one tap away.' },
];

const CitizenRegister = () => {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  const mismatch = form.confirm && form.password !== form.confirm;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (form.name.trim().length < 2) return setError('Please enter your full name.');
    if (!passwordStrength(form.password).meetsPolicy) return setError('Password must be at least 8 characters and include letters and numbers.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');

    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', { name: form.name.trim(), email: form.email.trim(), password: form.password });
      login(data.user, data.token);
      toast.success(`Registered. Welcome to the register, ${data.user.name.split(' ')[0]}.`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Citizen desk"
      formNo="GC-01A"
      title="Citizen registration"
      subtitle="Free of charge. Your details are kept private."
      icon={UserPlus}
      highlights={HIGHLIGHTS}
      footer={
        <>
          Already have an account?{' '}
          <Link to="/citizen/login" className="font-semibold text-forest-700 underline decoration-crop-400 decoration-2 underline-offset-4 hover:text-forest-900">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <Alert type="error">{error}</Alert>
        <Input label="Full name" name="name" icon={User} value={form.name} onChange={set} placeholder="Your full name" autoComplete="name" maxLength={100} required autoFocus />
        <Input
          label="Email address"
          name="email"
          type="email"
          icon={Mail}
          value={form.email}
          onChange={set}
          placeholder="you@example.com"
          autoComplete="email"
          inputMode="email"
          required
        />
        <PasswordInput name="password" value={form.password} onChange={set} required showStrength autoComplete="new-password" />
        <PasswordInput
          label="Confirm password"
          name="confirm"
          value={form.confirm}
          onChange={set}
          required
          autoComplete="new-password"
          error={mismatch ? 'Passwords do not match.' : undefined}
        />
        <Button type="submit" block size="lg" loading={loading} icon={UserPlus}>
          {loading ? 'Registering…' : 'Submit registration'}
        </Button>
      </form>
    </AuthShell>
  );
};

export default CitizenRegister;
