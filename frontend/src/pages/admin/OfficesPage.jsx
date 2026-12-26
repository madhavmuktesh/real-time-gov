import { useMemo, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { Building2, PlusCircle, Search, Pencil, Trash2, MapPin, Clock, Users, Crosshair, TriangleAlert, Satellite } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { Card, Alert, Badge, EmptyState } from '../../components/ui/Feedback';
import { Input, Textarea } from '../../components/ui/Field';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';

const OFFICE_TYPES = ['Revenue', 'Municipal', 'Police', 'Health', 'Education', 'Agriculture', 'Panchayat', 'Transport'];

const EMPTY_FORM = {
  officeName: '',
  departmentMinistry: '',
  officeType: '',
  officeDescription: '',
  jurisdiction: '',
  officeAddress: '',
  postalCode: '',
  phoneNumbers: '',
  faxNumber: '',
  officialEmail: '',
  websiteUrl: '',
  twitter: '',
  facebook: '',
  state: '',
  district: '',
  mandal: '',
  village: '',
  lat: '',
  lng: '',
  googleMapsLocation: '',
  workingHours: '09:00 AM - 05:00 PM',
  lunchBreakTiming: '01:00 PM - 02:00 PM',
  weeklyHolidays: 'Sunday, Second Saturday',
  publicHolidaysInfo: '',
};

const fromOffice = (o) => ({
  officeName: o.officeName || '',
  departmentMinistry: o.departmentMinistry || '',
  officeType: o.officeType || '',
  officeDescription: o.officeDescription || '',
  jurisdiction: o.jurisdiction || '',
  officeAddress: o.contact?.officeAddress || '',
  postalCode: o.contact?.postalCode || '',
  phoneNumbers: (o.contact?.phoneNumbers || []).join(', '),
  faxNumber: o.contact?.faxNumber || '',
  officialEmail: o.contact?.officialEmail || '',
  websiteUrl: o.contact?.websiteUrl || '',
  twitter: o.contact?.socialMediaLinks?.twitter || '',
  facebook: o.contact?.socialMediaLinks?.facebook || '',
  state: o.location?.state || '',
  district: o.location?.district || '',
  mandal: o.location?.mandal || '',
  village: o.location?.village || '',
  lat: o.location?.gpsCoordinates?.lat ?? '',
  lng: o.location?.gpsCoordinates?.lng ?? '',
  googleMapsLocation: o.location?.googleMapsLocation || '',
  workingHours: o.timings?.workingHours || '',
  lunchBreakTiming: o.timings?.lunchBreakTiming || '',
  weeklyHolidays: (o.timings?.weeklyHolidays || []).join(', '),
  publicHolidaysInfo: o.timings?.publicHolidaysInfo || '',
});

const splitList = (value) =>
  String(value)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

const toPayload = (f) => {
  const hasGps = String(f.lat).trim() !== '' && String(f.lng).trim() !== '';
  return {
    officeName: f.officeName.trim(),
    departmentMinistry: f.departmentMinistry.trim(),
    officeType: f.officeType.trim(),
    officeDescription: f.officeDescription.trim(),
    jurisdiction: f.jurisdiction.trim(),
    contact: {
      officeAddress: f.officeAddress.trim(),
      postalCode: f.postalCode.trim(),
      phoneNumbers: splitList(f.phoneNumbers),
      faxNumber: f.faxNumber.trim(),
      officialEmail: f.officialEmail.trim(),
      websiteUrl: f.websiteUrl.trim(),
      socialMediaLinks: { twitter: f.twitter.trim(), facebook: f.facebook.trim() },
    },
    location: {
      state: f.state.trim(),
      district: f.district.trim(),
      mandal: f.mandal.trim(),
      village: f.village.trim(),
      gpsCoordinates: hasGps ? { lat: Number(f.lat), lng: Number(f.lng) } : { lat: '', lng: '' },
      googleMapsLocation: f.googleMapsLocation.trim(),
    },
    timings: {
      workingHours: f.workingHours.trim(),
      lunchBreakTiming: f.lunchBreakTiming.trim(),
      weeklyHolidays: splitList(f.weeklyHolidays),
      publicHolidaysInfo: f.publicHolidaysInfo.trim(),
    },
  };
};

const Section = ({ title, description, children }) => (
  <fieldset className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
    <legend className="px-2 text-sm font-bold text-slate-900">{title}</legend>
    {description && <p className="-mt-1 mb-4 text-xs text-slate-500">{description}</p>}
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
  </fieldset>
);

const OfficesPage = () => {
  const { isSuperAdmin, offices, refreshOffices } = useOutletContext();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState('');
  const [editorOpen, setEditorOpen] = useState(isSuperAdmin && searchParams.get('new') === '1');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return offices;
    return offices.filter((o) =>
      [o.officeName, o.departmentMinistry, o.officeType, o.location?.district, o.location?.mandal, o.location?.village, o.location?.state]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q))
    );
  }, [offices, query]);

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (o) => {
    setEditingId(o._id);
    setForm(fromOffice(o));
    setFormError(null);
    setEditorOpen(true);
  };

  const closeEditor = () => {
    setEditorOpen(false);
    if (searchParams.has('new')) {
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const captureLocation = () => {
    if (!navigator.geolocation) {
      setFormError('Geolocation is not supported by this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({ ...f, lat: pos.coords.latitude.toFixed(6), lng: pos.coords.longitude.toFixed(6) }));
        setLocating(false);
        toast.info(`Location captured (±${Math.round(pos.coords.accuracy)} m).`);
      },
      () => {
        setLocating(false);
        setFormError('Unable to get your location. Allow location access and try again.');
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  const save = async (e) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload = toPayload(form);
      if (editingId) {
        await api.put(`/admin/offices/${editingId}`, payload);
        toast.success(`${payload.officeName} updated.`);
      } else {
        await api.post('/admin/offices', payload);
        toast.success(`${payload.officeName} created.`);
      }
      await refreshOffices();
      closeEditor();
    } catch (err) {
      const details = err.response?.data?.errors ? Object.values(err.response.data.errors).join(' ') : '';
      setFormError([getErrorMessage(err, 'Failed to save office.'), details].filter(Boolean).join(' '));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleteLoading(true);
    try {
      await api.delete(`/admin/offices/${deleting._id}`);
      toast.success(`${deleting.officeName} deleted.`);
      setDeleting(null);
      refreshOffices();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete office.'));
      setDeleting(null);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="animate-fade-up space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{isSuperAdmin ? 'Offices' : 'My Office'}</h1>
          <p className="mt-1.5 text-slate-500">{isSuperAdmin ? 'Government offices citizens can find and track live.' : 'Keep your office details accurate for citizens.'}</p>
        </div>
        {isSuperAdmin && (
          <Button icon={PlusCircle} onClick={openCreate}>
            Add office
          </Button>
        )}
      </div>

      {isSuperAdmin && offices.length > 0 && (
        <Input icon={Search} placeholder="Search by name, type, district, mandal…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search offices" />
      )}

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={Building2}
            title={query ? 'No offices match your search' : 'No offices yet'}
            description={query ? 'Try a different search term.' : isSuperAdmin ? 'Add the first government office to get started.' : 'Your office details are not available.'}
            action={
              isSuperAdmin &&
              !query && (
                <Button icon={PlusCircle} onClick={openCreate}>
                  Add office
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((o) => {
            const hasGps = o.location?.gpsCoordinates?.lat != null && o.location?.gpsCoordinates?.lng != null;
            return (
              <Card key={o._id} hover className="flex flex-col p-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-gradient-to-br from-brand-100 to-accent-100">
                    <Building2 className="h-6 w-6 text-brand-700" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-lg font-bold text-slate-900">{o.officeName}</h2>
                      <Badge tone="brand">{o.officeType}</Badge>
                    </div>
                    <p className="mt-0.5 truncate text-sm text-slate-500">{o.departmentMinistry}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button onClick={() => openEdit(o)} className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900" aria-label={`Edit ${o.officeName}`} title="Edit">
                      <Pencil className="h-4 w-4" />
                    </button>
                    {isSuperAdmin && (
                      <button onClick={() => setDeleting(o)} className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-800" aria-label={`Delete ${o.officeName}`} title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2 text-sm text-slate-600 sm:grid-cols-2">
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0 text-slate-500" />
                    <span className="truncate">{[o.location?.village, o.location?.mandal, o.location?.district].filter(Boolean).join(', ')}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="h-4 w-4 shrink-0 text-slate-500" />
                    <span className="truncate">{o.timings?.workingHours || '—'}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Users className="h-4 w-4 shrink-0 text-slate-500" />
                    {o.officerCount || 0} officer{o.officerCount === 1 ? '' : 's'}
                  </p>
                  <p className="flex items-center gap-2">
                    {hasGps ? (
                      <>
                        <Satellite className="h-4 w-4 shrink-0 text-emerald-700" />
                        <span className="text-emerald-700">Geofence active</span>
                      </>
                    ) : (
                      <Badge tone="amber">
                        <TriangleAlert className="h-3 w-3" /> GPS missing — check-in disabled
                      </Badge>
                    )}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={editorOpen}
        onClose={closeEditor}
        title={editingId ? 'Edit office' : 'Add a government office'}
        description="Fields marked * are required. GPS coordinates enable geofenced officer check-in."
        size="max-w-3xl"
        footer={
          <>
            <Button variant="secondary" onClick={closeEditor} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="office-form" loading={saving}>
              {editingId ? 'Save changes' : 'Create office'}
            </Button>
          </>
        }
      >
        <form id="office-form" onSubmit={save} className="space-y-5">
          <Alert type="error">{formError}</Alert>

          <Section title="Basic information">
            <Input label="Office name" name="officeName" required value={form.officeName} onChange={set} placeholder="Mandal Revenue Office" maxLength={150} className="sm:col-span-2" />
            <Input label="Department / Ministry" name="departmentMinistry" required value={form.departmentMinistry} onChange={set} placeholder="Revenue Department" maxLength={150} />
            <Input label="Office type" name="officeType" required value={form.officeType} onChange={set} placeholder="Revenue" list="office-types" maxLength={80} />
            <datalist id="office-types">
              {OFFICE_TYPES.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
            <Input label="Jurisdiction" name="jurisdiction" value={form.jurisdiction} onChange={set} placeholder="Area covered" maxLength={200} className="sm:col-span-2" />
            <Textarea label="Description" name="officeDescription" value={form.officeDescription} onChange={set} placeholder="Services offered by this office" maxLength={1000} className="sm:col-span-2" />
          </Section>

          <Section title="Contact details">
            <Textarea label="Office address" name="officeAddress" required value={form.officeAddress} onChange={set} rows={2} maxLength={400} className="sm:col-span-2" />
            <Input label="Postal code" name="postalCode" required value={form.postalCode} onChange={set} placeholder="500001" maxLength={10} />
            <Input label="Phone numbers" name="phoneNumbers" value={form.phoneNumbers} onChange={set} placeholder="040-2345678, 9876543210" hint="Separate multiple numbers with commas" />
            <Input label="Fax number" name="faxNumber" value={form.faxNumber} onChange={set} maxLength={20} />
            <Input label="Official email" name="officialEmail" type="email" value={form.officialEmail} onChange={set} placeholder="office@gov.in" />
            <Input label="Website" name="websiteUrl" type="url" value={form.websiteUrl} onChange={set} placeholder="https://example.gov.in" className="sm:col-span-2" />
            <Input label="Twitter / X" name="twitter" type="url" value={form.twitter} onChange={set} placeholder="https://x.com/office" />
            <Input label="Facebook" name="facebook" type="url" value={form.facebook} onChange={set} placeholder="https://facebook.com/office" />
          </Section>

          <Section title="Location" description="Stand at the office entrance and use your current location for the most accurate geofence.">
            <Input label="State" name="state" required value={form.state} onChange={set} placeholder="Telangana" maxLength={80} />
            <Input label="District" name="district" required value={form.district} onChange={set} placeholder="Hyderabad" maxLength={80} />
            <Input label="Mandal" name="mandal" required value={form.mandal} onChange={set} maxLength={80} />
            <Input label="Village / Town" name="village" required value={form.village} onChange={set} maxLength={80} />
            <Input label="Latitude" name="lat" type="number" step="any" min={-90} max={90} value={form.lat} onChange={set} placeholder="17.385044" />
            <Input label="Longitude" name="lng" type="number" step="any" min={-180} max={180} value={form.lng} onChange={set} placeholder="78.486671" />
            <div className="sm:col-span-2">
              <Button variant="secondary" size="sm" icon={Crosshair} onClick={captureLocation} loading={locating}>
                Use my current location
              </Button>
            </div>
            <Input label="Google Maps link" name="googleMapsLocation" type="url" value={form.googleMapsLocation} onChange={set} placeholder="https://maps.google.com/…" className="sm:col-span-2" />
          </Section>

          <Section title="Timings">
            <Input label="Working hours" name="workingHours" value={form.workingHours} onChange={set} maxLength={50} />
            <Input label="Lunch break" name="lunchBreakTiming" value={form.lunchBreakTiming} onChange={set} maxLength={50} />
            <Input label="Weekly holidays" name="weeklyHolidays" value={form.weeklyHolidays} onChange={set} hint="Comma separated" />
            <Input label="Public holidays info" name="publicHolidaysInfo" value={form.publicHolidaysInfo} onChange={set} placeholder="Closed on gazetted holidays" maxLength={300} />
          </Section>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={deleteLoading}
        title="Delete office?"
        confirmLabel="Delete office"
        description={deleting ? `${deleting.officeName} will be permanently removed. Offices with assigned officers or admins cannot be deleted.` : ''}
      />
    </div>
  );
};

export default OfficesPage;
