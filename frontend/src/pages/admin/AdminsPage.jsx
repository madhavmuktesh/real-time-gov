import { useCallback, useEffect, useState } from 'react';
import { Navigate, useOutletContext } from 'react-router-dom';
import { ShieldCheck, ShieldPlus, Trash2, Wand2, Mail, Building2, Copy, Check } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { timeAgo, formatDate } from '../../lib/format';
import { Card, Alert, Avatar, Badge, Skeleton, EmptyState } from '../../components/ui/Feedback';
import { Input, Select, PasswordInput } from '../../components/ui/Field';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';

const EMPTY = { name: '', email: '', password: '', role: 'office_admin', officeId: '' };

// Strong random password: 16 chars from an unambiguous alphabet, always with letters and digits
const generatePassword = () => {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*';
  const all = letters + digits + symbols;
  const bytes = new Uint32Array(16);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => all[b % all.length]);
  chars[0] = letters[bytes[0] % letters.length];
  chars[1] = digits[bytes[1] % digits.length];
  return chars.join('');
};

const AdminsPage = () => {
  const { isSuperAdmin, user, offices } = useOutletContext();
  const toast = useToast();

  const [admins, setAdmins] = useState(null);
  const [error, setError] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/users');
      setAdmins(data.admins || []);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load admins.'));
      setAdmins([]);
    }
  }, []);

  useEffect(() => {
    if (!isSuperAdmin) return undefined;
    let active = true;
    api
      .get('/admin/users')
      .then(({ data }) => active && setAdmins(data.admins || []))
      .catch((err) => {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load admins.'));
        setAdmins([]);
      });
    return () => {
      active = false;
    };
  }, [isSuperAdmin]);

  if (!isSuperAdmin) return <Navigate to="/admin" replace />;

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const openCreate = () => {
    setForm(EMPTY);
    setFormError(null);
    setCopied(false);
    setCreateOpen(true);
  };

  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(form.password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload = { name: form.name, email: form.email, password: form.password, role: form.role };
      if (form.role === 'office_admin') payload.officeId = form.officeId;
      const { data } = await api.post('/admin/users', payload);
      toast.success(data.message || 'Admin created.');
      setCreateOpen(false);
      load();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Failed to create admin.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleteLoading(true);
    try {
      await api.delete(`/admin/users/${deleting.id}`);
      toast.success(`${deleting.name} was removed.`);
      setDeleting(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to remove admin.'));
      setDeleting(null);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="animate-fade-up space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Administrators</h1>
          <p className="mt-1.5 text-slate-500">People who can manage offices, officers and attendance.</p>
        </div>
        <Button icon={ShieldPlus} onClick={openCreate}>
          Create admin
        </Button>
      </div>

      <Alert type="error">{error}</Alert>

      {admins === null ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      ) : admins.length === 0 ? (
        <Card>
          <EmptyState icon={ShieldCheck} title="No admins found" />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {admins.map((a) => {
            const isSelf = a.id === user?.id;
            return (
              <Card key={a.id} className="flex items-center gap-4 p-4">
                <Avatar name={a.name} size="h-12 w-12 text-sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-semibold text-slate-900">{a.name}</p>
                    <Badge tone={a.role === 'super_admin' ? 'brand' : 'teal'}>{a.role === 'super_admin' ? 'Super' : 'Office'}</Badge>
                    {isSelf && <Badge>You</Badge>}
                  </div>
                  <p className="truncate text-sm text-slate-500">{a.email}</p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {a.officeName ? `${a.officeName} · ` : ''}
                    {a.lastLoginAt ? `Last login ${timeAgo(a.lastLoginAt)}` : `Added ${formatDate(a.createdAt)}`}
                  </p>
                </div>
                {!isSelf && (
                  <button onClick={() => setDeleting(a)} className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-800" aria-label={`Remove ${a.name}`} title="Remove">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create administrator"
        description="Share the temporary password securely and ask them to change it after first login."
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="admin-form" icon={ShieldPlus} loading={saving}>
              Create admin
            </Button>
          </>
        }
      >
        <form id="admin-form" onSubmit={submit} className="space-y-4">
          <Alert type="error">{formError}</Alert>
          <Input label="Full name" name="name" required value={form.name} onChange={set} maxLength={100} />
          <Input label="Email" name="email" type="email" icon={Mail} required value={form.email} onChange={set} autoComplete="off" />
          <div>
            <PasswordInput label="Temporary password" name="password" required value={form.password} onChange={set} showStrength autoComplete="new-password" />
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                icon={Wand2}
                onClick={() => {
                  setForm((f) => ({ ...f, password: generatePassword() }));
                  setCopied(false);
                }}
              >
                Generate
              </Button>
              {form.password && (
                <Button size="sm" variant="ghost" icon={copied ? Check : Copy} onClick={copyPassword}>
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              )}
            </div>
          </div>
          <Select label="Access level" name="role" required value={form.role} onChange={set}>
            <option value="office_admin">Office Admin — manages one office</option>
            <option value="super_admin">Super Admin — full access</option>
          </Select>
          {form.role === 'office_admin' && (
            <Select label="Assigned office" name="officeId" icon={Building2} required value={form.officeId} onChange={set}>
              <option value="" disabled>
                Select an office…
              </option>
              {offices.map((o) => (
                <option key={o._id} value={o._id}>
                  {o.officeName}
                </option>
              ))}
            </Select>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={deleteLoading}
        title="Remove administrator?"
        confirmLabel="Remove admin"
        description={deleting ? `${deleting.name} (${deleting.email}) will lose admin access immediately.` : ''}
      />
    </div>
  );
};

export default AdminsPage;
