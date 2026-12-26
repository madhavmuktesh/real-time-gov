import { useCallback, useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { UserPlus, Search, Pencil, Send, Trash2, Users, Copy, Check, Building2, Filter, Mail, IdCard, Briefcase } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { STATUS_META, timeAgo } from '../../lib/format';
import { Card, Alert, Avatar, StatusBadge, Skeleton, EmptyState } from '../../components/ui/Feedback';
import { Stamp } from '../../components/ui/Classic';
import { Masthead } from './Ledger';
import { Input, Select } from '../../components/ui/Field';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';

const EMPTY_INVITE = { employeeId: '', name: '', email: '', designation: '', department: '', office: '' };

const CopyLink = ({ url }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked — the link is still visible to copy manually */
    }
  };
  return (
    <div className="mt-4 rounded-lg border border-dashed border-ink-900/25 bg-paper-100 p-3">
      <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-500">Activation slip · valid 48 hours · single use</p>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate font-mono text-xs text-forest-800">{url}</code>
        <Button size="sm" variant="secondary" icon={copied ? Check : Copy} onClick={copy}>
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
    </div>
  );
};

const OfficeOptions = ({ offices }) => (
  <>
    <option value="" disabled>
      Select an office…
    </option>
    {offices.map((o) => (
      <option key={o._id} value={o._id}>
        {o.officeName}
        {o.location?.district ? ` — ${o.location.district}` : ''}
      </option>
    ))}
  </>
);

const OfficersPage = () => {
  const { isSuperAdmin, offices } = useOutletContext();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [officers, setOfficers] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [officeFilter, setOfficeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Invite
  const [inviteOpen, setInviteOpen] = useState(searchParams.get('invite') === '1');
  const [inviteForm, setInviteForm] = useState(EMPTY_INVITE);
  const [inviteError, setInviteError] = useState(null);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteResult, setInviteResult] = useState(null);

  // Edit / delete / resend
  const [editing, setEditing] = useState(null);
  const [editError, setEditError] = useState(null);
  const [editLoading, setEditLoading] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [resendResult, setResendResult] = useState(null);
  const [resendingId, setResendingId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(async () => {
    try {
      const params = {};
      if (debouncedQuery) params.q = debouncedQuery;
      if (officeFilter && isSuperAdmin) params.office = officeFilter;
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get('/admin/officers', { params });
      setOfficers(data.officers || []);
      setLoadError(null);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Failed to load officers.'));
      setOfficers([]);
    }
  }, [debouncedQuery, officeFilter, statusFilter, isSuperAdmin]);

  useEffect(() => {
    let active = true;
    const params = {};
    if (debouncedQuery) params.q = debouncedQuery;
    if (officeFilter && isSuperAdmin) params.office = officeFilter;
    if (statusFilter) params.status = statusFilter;
    api
      .get('/admin/officers', { params })
      .then(({ data }) => {
        if (!active) return;
        setOfficers(data.officers || []);
        setLoadError(null);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(getErrorMessage(err, 'Failed to load officers.'));
        setOfficers([]);
      });
    return () => {
      active = false;
    };
  }, [debouncedQuery, officeFilter, statusFilter, isSuperAdmin]);

  const closeInvite = () => {
    setInviteOpen(false);
    setInviteForm(EMPTY_INVITE);
    setInviteError(null);
    setInviteResult(null);
    if (searchParams.has('invite')) {
      searchParams.delete('invite');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const setInvite = (e) => setInviteForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submitInvite = async (e) => {
    e.preventDefault();
    setInviteError(null);
    setInviteLoading(true);
    try {
      const payload = { ...inviteForm };
      if (!isSuperAdmin) delete payload.office;
      const { data } = await api.post('/admin/officers/invite', payload);
      toast.success(data.message || 'Officer invited.');
      load();
      if (data.devSetupUrl) {
        setInviteResult({ name: inviteForm.name, url: data.devSetupUrl });
      } else {
        closeInvite();
      }
    } catch (err) {
      setInviteError(getErrorMessage(err, 'Failed to send invite.'));
    } finally {
      setInviteLoading(false);
    }
  };

  const openEdit = (o) => {
    setEditError(null);
    setEditing({ _id: o._id, name: o.name, designation: o.designation, department: o.department, office: o.office?._id || '' });
  };

  const submitEdit = async (e) => {
    e.preventDefault();
    setEditError(null);
    setEditLoading(true);
    try {
      const payload = { name: editing.name, designation: editing.designation, department: editing.department };
      if (isSuperAdmin && editing.office) payload.office = editing.office;
      await api.put(`/admin/officers/${editing._id}`, payload);
      toast.success('Officer updated.');
      setEditing(null);
      load();
    } catch (err) {
      setEditError(getErrorMessage(err, 'Failed to update officer.'));
    } finally {
      setEditLoading(false);
    }
  };

  const confirmDelete = async () => {
    setDeleteLoading(true);
    try {
      await api.delete(`/admin/officers/${deleting._id}`);
      toast.success(`${deleting.name} was removed.`);
      setDeleting(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to remove officer.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  const resend = async (o) => {
    setResendingId(o._id);
    try {
      const { data } = await api.post(`/admin/officers/${o._id}/resend-invite`);
      toast.success(data.message || 'Invitation re-sent.');
      if (data.devSetupUrl) setResendResult({ name: o.name, url: data.devSetupUrl });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to resend invite.'));
    } finally {
      setResendingId(null);
    }
  };

  const renderActions = (o) => (
    <div className="flex items-center justify-end gap-0.5">
      <button onClick={() => openEdit(o)} className="flex h-10 w-10 items-center justify-center rounded-md text-ink-500 transition hover:bg-ink-900/5 hover:text-ink-900" aria-label={`Edit ${o.name}`} title="Edit">
        <Pencil className="h-4 w-4" />
      </button>
      {!o.activated && (
        <button
          onClick={() => resend(o)}
          disabled={resendingId === o._id}
          className="flex h-10 w-10 items-center justify-center rounded-md text-ink-500 transition hover:bg-ink-900/5 hover:text-forest-800 disabled:opacity-50"
          aria-label={`Resend invite to ${o.name}`}
          title="Resend invite"
        >
          <Send className={`h-4 w-4 ${resendingId === o._id ? 'animate-pulse' : ''}`} />
        </button>
      )}
      <button onClick={() => setDeleting(o)} className="flex h-10 w-10 items-center justify-center rounded-md text-ink-500 transition hover:bg-vermilion-50 hover:text-vermilion-700" aria-label={`Remove ${o.name}`} title="Remove">
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );

  return (
    <div className="animate-fade-up space-y-6">
      <Masthead
        eyebrow="Register of officers"
        title="Officers"
        subtitle="Every officer on the roll — invite new staff, amend particulars and watch duty status."
        actions={
          <Button icon={UserPlus} onClick={() => setInviteOpen(true)}>
            Invite officer
          </Button>
        }
      />

      <Card className="flex flex-col gap-3 rounded-xl p-4 md:flex-row">
        <Input icon={Search} placeholder="Search name, ID, email, designation…" value={query} onChange={(e) => setQuery(e.target.value)} className="flex-1" aria-label="Search officers" />
        {isSuperAdmin && (
          <Select icon={Building2} value={officeFilter} onChange={(e) => setOfficeFilter(e.target.value)} className="md:w-64" aria-label="Filter by office">
            <option value="">All offices</option>
            {offices.map((o) => (
              <option key={o._id} value={o._id}>
                {o.officeName}
              </option>
            ))}
          </Select>
        )}
        <Select icon={Filter} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="md:w-48" aria-label="Filter by status">
          <option value="">All statuses</option>
          {Object.entries(STATUS_META).map(([key, meta]) => (
            <option key={key} value={key}>
              {meta.label}
            </option>
          ))}
        </Select>
      </Card>

      <Alert type="error">{loadError}</Alert>

      {officers === null ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      ) : officers.length === 0 ? (
        <Card>
          <EmptyState
            icon={Users}
            title={debouncedQuery || statusFilter || officeFilter ? 'No officers match your filters' : 'No officers yet'}
            description={debouncedQuery || statusFilter || officeFilter ? 'Try a different search or clear the filters.' : 'Invite your first officer to get started.'}
            action={
              !(debouncedQuery || statusFilter || officeFilter) && (
                <Button icon={UserPlus} onClick={() => setInviteOpen(true)}>
                  Invite officer
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden overflow-hidden md:block">
            <div className="relative overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b-2 border-ink-900/70 bg-paper-200/50 text-[10px] uppercase tracking-[0.18em] text-ink-600">
                  <tr>
                    <th className="w-12 px-5 py-3 font-bold">No.</th>
                    <th className="px-5 py-3 font-bold">Officer</th>
                    <th className="px-5 py-3 font-bold">Employee ID</th>
                    <th className="px-5 py-3 font-bold">Role</th>
                    {isSuperAdmin && <th className="px-5 py-3 font-bold">Office</th>}
                    <th className="px-5 py-3 font-bold">Status</th>
                    <th className="px-5 py-3 text-right font-bold">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-900/10">
                  {officers.map((o, i) => (
                    <tr key={o._id} className="transition hover:bg-paper-100">
                      <td className="px-5 py-4 font-mono text-xs text-ink-400 tabular">{String(i + 1).padStart(3, '0')}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={o.name} size="h-10 w-10 text-xs" />
                          <div className="min-w-0">
                            <p className="truncate font-serif text-[16px] font-semibold text-ink-900">{o.name}</p>
                            <p className="truncate text-xs text-ink-500">{o.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 font-mono text-xs font-semibold text-forest-800">{o.employeeId}</td>
                      <td className="px-5 py-4">
                        <p className="text-ink-800">{o.designation}</p>
                        <p className="text-xs text-ink-500">{o.department}</p>
                      </td>
                      {isSuperAdmin && <td className="px-5 py-4 text-ink-600">{o.office?.officeName || '—'}</td>}
                      <td className="px-5 py-4">
                        <div className="flex flex-col items-start gap-1.5">
                          {o.activated ? <StatusBadge status={o.currentStatus} /> : <Stamp tone="brass" animate={false} className="!rotate-[-3deg] !px-2 !py-0.5 !text-[10px]">Pending</Stamp>}
                          {o.lastLoginAt && <span className="text-[11px] text-ink-500">Last login {timeAgo(o.lastLoginAt)}</span>}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        {renderActions(o)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile cards */}
          <ol className="divide-y divide-ink-900/10 overflow-hidden rounded-xl border border-ink-900/12 bg-paper-50 shadow-card md:hidden">
            {officers.map((o, i) => (
              <li key={o._id} className="p-4">
                <div className="flex items-start gap-3">
                  <span className="mt-1 w-7 shrink-0 font-mono text-[11px] text-ink-400 tabular">{String(i + 1).padStart(3, '0')}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-serif text-[17px] font-semibold text-ink-900">{o.name}</p>
                    <p className="font-mono text-[11px] font-semibold text-forest-800">{o.employeeId}</p>
                    <p className="mt-0.5 truncate text-xs text-ink-500">{o.email}</p>
                  </div>
                  {renderActions(o)}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 pl-10 text-xs text-ink-600">
                  {o.activated ? <StatusBadge status={o.currentStatus} /> : <Stamp tone="brass" animate={false} className="!rotate-[-3deg] !px-2 !py-0.5 !text-[10px]">Pending</Stamp>}
                  <span>
                    {o.designation} · {o.department}
                  </span>
                  {isSuperAdmin && o.office?.officeName && <span className="font-serif italic text-ink-500">{o.office.officeName}</span>}
                </div>
              </li>
            ))}
          </ol>
        </>
      )}

      {/* Invite modal */}
      <Modal
        open={inviteOpen}
        onClose={closeInvite}
        title={inviteResult ? 'Officer entered in the register' : 'Invite an officer'}
        description={inviteResult ? undefined : 'They will receive a secure one-time link to set their password.'}
        size="max-w-2xl"
        footer={
          inviteResult ? (
            <Button onClick={closeInvite}>Done</Button>
          ) : (
            <>
              <Button variant="secondary" onClick={closeInvite} disabled={inviteLoading}>
                Cancel
              </Button>
              <Button type="submit" form="invite-form" icon={Send} loading={inviteLoading}>
                Send invitation
              </Button>
            </>
          )
        }
      >
        {inviteResult ? (
          <Alert type="success" title={`${inviteResult.name} has been added`}>
            Email delivery is not configured on the server, so share this one-time setup link with the officer directly. It expires in 48 hours.
            <CopyLink url={inviteResult.url} />
          </Alert>
        ) : (
          <form id="invite-form" onSubmit={submitInvite} className="space-y-4">
            <Alert type="error">{inviteError}</Alert>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Employee ID" name="employeeId" icon={IdCard} required value={inviteForm.employeeId} onChange={setInvite} placeholder="AP-REV-405" maxLength={50} />
              <Input label="Full name" name="name" required value={inviteForm.name} onChange={setInvite} placeholder="Officer's full name" maxLength={100} />
              <Input label="Work email" name="email" type="email" icon={Mail} required value={inviteForm.email} onChange={setInvite} placeholder="name@gov.in" className="sm:col-span-2" />
              <Input label="Designation" name="designation" icon={Briefcase} required value={inviteForm.designation} onChange={setInvite} placeholder="Tahsildar" maxLength={100} />
              <Input label="Department" name="department" required value={inviteForm.department} onChange={setInvite} placeholder="Revenue" maxLength={100} />
              {isSuperAdmin && (
                <Select label="Assigned office" name="office" icon={Building2} required value={inviteForm.office} onChange={setInvite} className="sm:col-span-2">
                  <OfficeOptions offices={offices} />
                </Select>
              )}
            </div>
          </form>
        )}
      </Modal>

      {/* Edit modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit officer"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)} disabled={editLoading}>
              Cancel
            </Button>
            <Button type="submit" form="edit-officer-form" loading={editLoading}>
              Save changes
            </Button>
          </>
        }
      >
        {editing && (
          <form id="edit-officer-form" onSubmit={submitEdit} className="space-y-4">
            <Alert type="error">{editError}</Alert>
            <Input label="Full name" required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} maxLength={100} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Designation" required value={editing.designation} onChange={(e) => setEditing({ ...editing, designation: e.target.value })} maxLength={100} />
              <Input label="Department" required value={editing.department} onChange={(e) => setEditing({ ...editing, department: e.target.value })} maxLength={100} />
            </div>
            {isSuperAdmin && (
              <Select label="Assigned office" icon={Building2} required value={editing.office} onChange={(e) => setEditing({ ...editing, office: e.target.value })} hint="Moving an officer resets their live status to Off Duty.">
                <OfficeOptions offices={offices} />
              </Select>
            )}
          </form>
        )}
      </Modal>

      {/* Resend result (dev, no SMTP) */}
      <Modal open={Boolean(resendResult)} onClose={() => setResendResult(null)} title="New setup link" footer={<Button onClick={() => setResendResult(null)}>Done</Button>}>
        {resendResult && (
          <Alert type="info" title={`Setup link for ${resendResult.name}`}>
            Email is not configured on the server. Share this one-time link with the officer directly.
            <CopyLink url={resendResult.url} />
          </Alert>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={deleteLoading}
        title="Remove officer?"
        confirmLabel="Remove officer"
        description={deleting ? `${deleting.name} (${deleting.employeeId}) will lose access immediately and disappear from the public roster. This cannot be undone.` : ''}
      />
    </div>
  );
};

export default OfficersPage;
