import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { passwordStrength } from '../../lib/format';
import { PasswordInput } from '../ui/Field';
import { Alert } from '../ui/Feedback';
import Button from '../ui/Button';
import { useToast } from '../ui/Toast';

const EMPTY = { currentPassword: '', newPassword: '', confirm: '' };

/** Change-password form; `endpoint` differs per role (e.g. /officers/password). */
const ChangePasswordForm = ({ endpoint }) => {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!passwordStrength(form.newPassword).meetsPolicy) return setError('New password must be 8+ characters with letters and numbers.');
    if (form.newPassword !== form.confirm) return setError('New passwords do not match.');
    if (form.newPassword === form.currentPassword) return setError('New password must be different from the current one.');

    setLoading(true);
    try {
      const { data } = await api.put(endpoint, { currentPassword: form.currentPassword, newPassword: form.newPassword });
      toast.success(data.message || 'Password updated.');
      setForm(EMPTY);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Alert type="error">{error}</Alert>
      <PasswordInput label="Current password" name="currentPassword" value={form.currentPassword} onChange={set} required autoComplete="current-password" />
      <PasswordInput label="New password" name="newPassword" value={form.newPassword} onChange={set} required showStrength autoComplete="new-password" />
      <PasswordInput label="Confirm new password" name="confirm" value={form.confirm} onChange={set} required autoComplete="new-password" />
      <Button type="submit" icon={KeyRound} loading={loading}>
        Update password
      </Button>
    </form>
  );
};

export default ChangePasswordForm;
