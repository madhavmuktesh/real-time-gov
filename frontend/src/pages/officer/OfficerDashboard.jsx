import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  RefreshCcw,
  MapPin,
  Clock,
  LogIn,
  LogOut,
  Briefcase,
  Navigation,
  Coffee,
  Send,
  Building2,
  IdCard,
  Layers,
  ShieldCheck,
  CircleCheck,
  Timer,
  MessageSquareText,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatDuration, formatTime, greeting, toLocalInputValue, statusMeta } from '../../lib/format';
import { Card, Alert, PageLoader, StatusBadge, Badge } from '../../components/ui/Feedback';
import { Input, Textarea } from '../../components/ui/Field';
import Button from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';

/* ---------- helpers ---------- */

const MAX_PHOTO_CHARS = 540 * 1024;
const MAX_SIDE = 640;

/** Closing time (minutes of day) from "09:00 AM - 05:00 PM", or null. */
const parseClosingMinutes = (text = '') => {
  const parts = text.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/gi);
  if (!parts || parts.length < 2) return null;
  const m = parts[1].match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i);
  let h = Number(m[1]);
  const meridiem = m[3]?.toUpperCase();
  if (meridiem === 'PM' && h < 12) h += 12;
  if (meridiem === 'AM' && h === 12) h = 0;
  return h * 60 + Number(m[2] || 0);
};

const defaultShiftEnd = (workingHours) => {
  const minEnd = Date.now() + 10 * 60 * 1000;
  const closing = parseClosingMinutes(workingHours);
  if (closing !== null) {
    const d = new Date();
    d.setHours(Math.floor(closing / 60), closing % 60, 0, 0);
    if (d.getTime() > minEnd) return toLocalInputValue(d);
  }
  return toLocalInputValue(Date.now() + 8 * 60 * 60 * 1000);
};

const getPosition = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Location services are not supported on this device.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(pos.coords),
      (err) => {
        const messages = {
          1: 'Location permission denied. Allow location access in your browser settings to check in.',
          2: 'Your location is unavailable. Move to an open area and try again.',
          3: 'Getting your location timed out. Please try again.',
        };
        reject(new Error(messages[err.code] || 'Unable to get your location.'));
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  });

const useNow = (interval = 1000) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(t);
  }, [interval]);
  return now;
};

const STATUS_OPTIONS = [
  { value: 'Working', icon: Briefcase, hint: 'At my desk' },
  { value: 'Field Duty', icon: Navigation, hint: 'Out on official work' },
  { value: 'On Break', icon: Coffee, hint: 'Back shortly' },
];

/* ---------- step wrapper ---------- */

const Step = ({ n, title, done, children }) => (
  <div className="relative pl-12">
    <span
      className={`absolute left-0 top-0 flex h-8 w-8 items-center justify-center rounded-full border text-sm font-bold ${
        done ? 'border-emerald-300 bg-emerald-100 text-emerald-700' : 'border-slate-300 bg-slate-50 text-slate-600'
      }`}
    >
      {done ? <CircleCheck className="h-4 w-4" /> : n}
    </span>
    <h3 className="mb-3 pt-1 font-semibold text-slate-900">{title}</h3>
    {children}
  </div>
);

/* ---------- check-in wizard ---------- */

const CheckInWizard = ({ office, radius, onCheckedIn }) => {
  const toast = useToast();
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [shiftEnd, setShiftEnd] = useState(() => defaultShiftEnd(office?.timings?.workingHours));
  const [minShiftEnd] = useState(() => toLocalInputValue(Date.now() + 10 * 60 * 1000));
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [phase, setPhase] = useState('');
  const [error, setError] = useState(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  useEffect(() => {
    if (cameraOn && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOn]);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera is not supported in this browser. Use a recent version of Chrome, Safari or Firefox over HTTPS.');
      return;
    }
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false });
      setCameraOn(true);
    } catch (err) {
      setCameraError(
        err.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow camera access in your browser settings and try again.'
          : err.name === 'NotFoundError'
            ? 'No camera was found on this device.'
            : 'Could not start the camera. Close other apps using it and try again.'
      );
    }
  };

  const capture = () => {
    const video = videoRef.current;
    if (!video?.videoWidth) return;
    const scale = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    // Mirror so the saved selfie matches the preview
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    let data = canvas.toDataURL('image/jpeg', 0.7);
    if (data.length > MAX_PHOTO_CHARS) data = canvas.toDataURL('image/jpeg', 0.5);
    if (data.length > MAX_PHOTO_CHARS) {
      setCameraError('The photo is too large. Please try again.');
      return;
    }
    setPhoto(data);
    stopCamera();
  };

  const retake = () => {
    setPhoto(null);
    startCamera();
  };

  const submit = async () => {
    setError(null);
    if (!photo) return setError('Take a selfie first.');
    const end = new Date(shiftEnd);
    if (Number.isNaN(end.getTime()) || end.getTime() < Date.now() + 5 * 60 * 1000) {
      return setError('Shift end must be at least a few minutes from now.');
    }

    setSubmitting(true);
    try {
      setPhase('Getting your location…');
      const coords = await getPosition();
      setPhase('Verifying check-in…');
      const { data } = await api.post('/officers/check-in', {
        lat: coords.latitude,
        lng: coords.longitude,
        accuracy: Math.round(coords.accuracy),
        expectedCheckOut: end.toISOString(),
        checkInPhotoUrl: photo,
        initialComment: note.trim() || undefined,
      });
      toast.success(data.message || 'Checked in.');
      onCheckedIn(data.log);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
      setPhase('');
    }
  };

  return (
    <Card className="relative overflow-hidden p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-accent-100 blur-3xl" />
      <div className="relative mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Start your shift</h2>
          <p className="mt-1 text-sm text-slate-500">Three quick steps — selfie, shift time, and location check.</p>
        </div>
        <Badge tone="slate">Not checked in</Badge>
      </div>

      <div className="relative space-y-8">
        <Step n={1} title="Take a selfie" done={Boolean(photo)}>
          <Alert type="warning" className="mb-3">
            {cameraError}
          </Alert>
          {photo ? (
            <div className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200">
              <img src={photo} alt="Your check-in selfie" className="aspect-[4/3] w-full object-cover" />
              <Button size="sm" variant="secondary" icon={RefreshCcw} onClick={retake} className="absolute right-3 top-3 bg-white/85 backdrop-blur">
                Retake
              </Button>
            </div>
          ) : cameraOn ? (
            <div className="w-full max-w-sm">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black">
                <video ref={videoRef} autoPlay playsInline muted className="aspect-[4/3] w-full -scale-x-100 object-cover" />
              </div>
              <div className="mt-3 flex gap-2">
                <Button icon={Camera} onClick={capture} className="flex-1">
                  Capture
                </Button>
                <Button variant="ghost" onClick={stopCamera}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <button
              onClick={startCamera}
              className="flex aspect-[4/3] w-full max-w-sm flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-500 transition hover:border-brand-300 hover:bg-brand-50 hover:text-slate-900"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-gradient shadow-glow">
                <Camera className="h-6 w-6 text-white" />
              </span>
              <span className="font-semibold">Open camera</span>
            </button>
          )}
        </Step>

        <Step n={2} title="Confirm your shift" done={Boolean(shiftEnd)}>
          <div className="grid max-w-xl gap-4 sm:grid-cols-2">
            <Input
              type="datetime-local"
              label="Shift ends at"
              icon={Clock}
              value={shiftEnd}
              min={minShiftEnd}
              onChange={(e) => setShiftEnd(e.target.value)}
              required
              hint="You'll be checked out automatically at this time."
            />
            <Input label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="e.g. Public grievance day" />
          </div>
        </Step>

        <Step n={3} title="Verify location & check in" done={false}>
          <p className="mb-4 flex items-center gap-2 text-sm text-slate-500">
            <MapPin className="h-4 w-4 text-accent-700" /> You must be within {radius} m of {office?.officeName || 'your office'}.
          </p>
          <Alert type="error" className="mb-4">
            {error}
          </Alert>
          <Button variant="success" size="lg" icon={LogIn} loading={submitting} disabled={!photo} onClick={submit}>
            {submitting ? phase || 'Checking in…' : 'Check in now'}
          </Button>
        </Step>
      </div>
    </Card>
  );
};

/* ---------- active shift ---------- */

const ActiveShift = ({ log, status, statusNote: initialNote, onStatusChange, onLogChange, onCheckedOut }) => {
  const toast = useToast();
  const now = useNow(1000);
  const [selected, setSelected] = useState(status);
  const [statusNote, setStatusNote] = useState(initialNote || '');
  const [savingStatus, setSavingStatus] = useState(false);
  const [update, setUpdate] = useState('');
  const [savingUpdate, setSavingUpdate] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [closingNote, setClosingNote] = useState('');
  const [checkingOut, setCheckingOut] = useState(false);

  const start = new Date(log.checkInTime).getTime();
  const end = new Date(log.expectedCheckOut).getTime();
  const progress = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
  const elapsedSec = Math.max(0, Math.floor((now - start) / 1000));
  const clock = [Math.floor(elapsedSec / 3600), Math.floor((elapsedSec % 3600) / 60), elapsedSec % 60].map((n) => String(n).padStart(2, '0')).join(':');

  const trail = (log.comments || '').split(' | ').filter(Boolean).reverse();

  const send = async (body) => {
    const { data } = await api.put('/officers/status', body);
    const { data: today } = await api.get('/officers/attendance/today');
    if (today.log) onLogChange(today.log);
    return data;
  };

  const saveStatus = async () => {
    setSavingStatus(true);
    try {
      const data = await send({ newStatus: selected, statusNote: statusNote.trim() });
      onStatusChange(data.officer.currentStatus, data.officer.statusNote);
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingStatus(false);
    }
  };

  const saveUpdate = async (e) => {
    e.preventDefault();
    if (!update.trim()) return;
    setSavingUpdate(true);
    try {
      await send({ newStatus: status, statusNote: initialNote || '', updateComment: update.trim() });
      setUpdate('');
      toast.success('Work update added.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingUpdate(false);
    }
  };

  const checkOut = async () => {
    setCheckingOut(true);
    try {
      const { data } = await api.post('/officers/check-out', { closingComment: closingNote.trim() || undefined });
      toast.success(data.message || 'Checked out.');
      setConfirmOpen(false);
      onCheckedOut();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCheckingOut(false);
    }
  };

  const statusDirty = selected !== status || statusNote.trim() !== (initialNote || '');

  return (
    <div className="space-y-6">
      {/* Shift timer */}
      <Card className="relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-emerald-100 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div>
            <div className="flex items-center gap-2">
              <StatusBadge status={status} />
              {log.checkInLocation?.distanceMeters !== undefined && <Badge tone="teal">{log.checkInLocation.distanceMeters} m from office</Badge>}
            </div>
            <p className="mt-5 text-sm font-medium text-slate-500">Time on shift</p>
            <p className="mt-1 font-mono text-5xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-6xl">{clock}</p>
          </div>
          <div className="grid grid-cols-2 gap-6 text-sm">
            <div>
              <p className="text-slate-500">Checked in</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{formatTime(log.checkInTime)}</p>
            </div>
            <div>
              <p className="text-slate-500">Shift ends</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{formatTime(log.expectedCheckOut)}</p>
            </div>
          </div>
        </div>
        <div className="relative mt-6">
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-accent-400 transition-all duration-1000" style={{ width: `${progress}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-xs text-slate-500">
            <span>{Math.round(progress)}% of shift</span>
            <span>{now < end ? `${formatDuration(now, end)} remaining` : 'Shift time reached'}</span>
          </div>
        </div>
        <div className="relative mt-6 flex justify-end">
          <Button variant="danger" icon={LogOut} onClick={() => setConfirmOpen(true)}>
            Check out
          </Button>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Live status */}
        <Card className="p-6">
          <h2 className="font-bold text-slate-900">Live status</h2>
          <p className="mt-1 text-sm text-slate-500">Citizens see this instantly on the public roster.</p>
          <div className="mt-5 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Status">
            {STATUS_OPTIONS.map(({ value, icon: Icon, hint }) => {
              const active = selected === value;
              const meta = statusMeta(value);
              return (
                <button
                  key={value}
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelected(value)}
                  className={`flex flex-col items-center gap-2 rounded-xl border px-2 py-4 text-center transition ${
                    active ? `${meta.chip} ring-2 ring-slate-200` : 'border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-300 hover:text-slate-800'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-sm font-semibold">{meta.label}</span>
                  <span className="hidden text-[11px] opacity-70 sm:block">{hint}</span>
                </button>
              );
            })}
          </div>
          <Input
            className="mt-4"
            label="Public note (optional)"
            value={statusNote}
            onChange={(e) => setStatusNote(e.target.value)}
            maxLength={140}
            placeholder="e.g. At collectorate meeting till 3 PM"
            hint={`${statusNote.length}/140`}
          />
          <Button className="mt-4" icon={Send} loading={savingStatus} disabled={!statusDirty} onClick={saveStatus}>
            Update status
          </Button>
        </Card>

        {/* Activity log */}
        <Card className="flex flex-col p-6">
          <h2 className="font-bold text-slate-900">Today&apos;s activity</h2>
          <p className="mt-1 text-sm text-slate-500">Private work log, visible to your administrators.</p>
          <form onSubmit={saveUpdate} className="mt-5 space-y-3">
            <Textarea value={update} onChange={(e) => setUpdate(e.target.value)} maxLength={500} rows={2} placeholder="Add a work update…" aria-label="Work update" />
            <Button type="submit" variant="secondary" size="sm" icon={MessageSquareText} loading={savingUpdate} disabled={!update.trim()}>
              Add update
            </Button>
          </form>
          <ol className="mt-5 max-h-64 space-y-3 overflow-y-auto border-l border-slate-200 pl-4">
            {trail.map((entry, i) => {
              const idx = entry.indexOf(': ');
              const label = idx > 0 ? entry.slice(0, idx) : '';
              const text = idx > 0 ? entry.slice(idx + 2) : entry;
              return (
                <li key={`${i}-${entry}`} className="relative">
                  <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-brand-400" />
                  {label && <p className="text-xs font-semibold text-brand-700">{label}</p>}
                  <p className="text-sm text-slate-600">{text}</p>
                </li>
              );
            })}
          </ol>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => !checkingOut && setConfirmOpen(false)}
        onConfirm={checkOut}
        loading={checkingOut}
        danger={false}
        title="End your shift?"
        confirmLabel="Check out"
        description={
          <>
            You have worked <strong className="text-slate-900">{formatDuration(log.checkInTime, now)}</strong> today. Your status will switch to Off Duty.
          </>
        }
      >
        <textarea
          value={closingNote}
          onChange={(e) => setClosingNote(e.target.value)}
          maxLength={500}
          rows={2}
          className="field resize-none"
          placeholder="Closing note (optional)"
          aria-label="Closing note"
        />
      </ConfirmDialog>
    </div>
  );
};

/* ---------- page ---------- */

const OfficerDashboard = () => {
  const [profile, setProfile] = useState(null);
  const [log, setLog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(
    () =>
      Promise.all([api.get('/officers/me'), api.get('/officers/attendance/today')])
        .then(([{ data: me }, { data: today }]) => {
          setProfile(me);
          setLog(today.log);
        })
        .catch((err) => setError(getErrorMessage(err)))
        .finally(() => setLoading(false)),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  const retry = () => {
    setError(null);
    setLoading(true);
    load();
  };

  if (loading) return <PageLoader label="Loading your workspace…" />;
  if (error)
    return (
      <Card className="mx-auto max-w-lg space-y-4 p-6">
        <Alert type="error" title="Couldn't load your dashboard">
          {error}
        </Alert>
        <Button variant="secondary" icon={RefreshCcw} onClick={retry}>
          Try again
        </Button>
      </Card>
    );

  const office = profile?.office;

  return (
    <div className="space-y-8">
      <header className="animate-fade-up">
        <p className="text-sm font-semibold text-brand-700">{greeting()},</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{profile?.name}</h1>
        <p className="mt-2 flex items-center gap-2 text-slate-500">
          <Building2 className="h-4 w-4" /> {office?.officeName || 'No office assigned'}
        </p>
      </header>

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          {log ? (
            <ActiveShift
              key={log._id}
              log={log}
              status={profile.currentStatus === 'Inactive' ? 'Working' : profile.currentStatus}
              statusNote={profile.statusNote}
              onLogChange={setLog}
              onStatusChange={(currentStatus, statusNote) => setProfile((p) => ({ ...p, currentStatus, statusNote }))}
              onCheckedOut={() => {
                setLog(null);
                setProfile((p) => ({ ...p, currentStatus: 'Inactive', statusNote: '' }));
              }}
            />
          ) : (
            <CheckInWizard
              office={office}
              radius={profile?.geofenceRadiusMeters || 100}
              onCheckedIn={(newLog) => {
                setLog(newLog);
                setProfile((p) => ({ ...p, currentStatus: 'Working', statusNote: '' }));
              }}
            />
          )}
        </div>

        <aside className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">Your details</h2>
            <dl className="space-y-3 text-sm">
              {[
                [IdCard, 'Employee ID', profile?.employeeId],
                [Briefcase, 'Designation', profile?.designation],
                [Layers, 'Department', profile?.department],
              ].map(([Icon, label, value]) => (
                <div key={label} className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0 text-slate-500" />
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="ml-auto truncate font-semibold text-slate-900">{value || '—'}</dd>
                </div>
              ))}
            </dl>
          </Card>

          {office && (
            <Card className="p-5">
              <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">Your office</h2>
              <p className="font-semibold text-slate-900">{office.officeName}</p>
              <div className="mt-3 space-y-2.5 text-sm text-slate-500">
                <p className="flex gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                  {office.contact?.officeAddress}
                </p>
                <p className="flex gap-2.5">
                  <Timer className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                  {office.timings?.workingHours}
                </p>
                <p className="flex gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  You must be within {profile?.geofenceRadiusMeters || 100} m of the office to check in.
                </p>
              </div>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
};

export default OfficerDashboard;
